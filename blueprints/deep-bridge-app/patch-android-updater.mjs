#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const androidMainDir = path.join(rootDir, "src-tauri/gen/android/app/src/main");
const manifestPath = path.join(androidMainDir, "AndroidManifest.xml");
const xmlDir = path.join(androidMainDir, "res/xml");
const filePathsXml = path.join(xmlDir, "update_file_paths.xml");
const javaDir = path.join(androidMainDir, "java");

if (!fs.existsSync(manifestPath)) {
  console.error("AndroidManifest.xml not found at", manifestPath);
  process.exit(1);
}

// 1. Write FileProvider path whitelist (strictly scoped to cacheDir/updates/)
fs.mkdirSync(xmlDir, { recursive: true });
fs.writeFileSync(
  filePathsXml,
  `<?xml version="1.0" encoding="utf-8"?>
<paths>
    <cache-path name="updates" path="updates/" />
</paths>
`,
  "utf8"
);
console.log("Wrote", filePathsXml);

// 2. Patch AndroidManifest.xml with REQUEST_INSTALL_PACKAGES + FileProvider
let manifest = fs.readFileSync(manifestPath, "utf8");
const installPerm =
  '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />';
if (!manifest.includes("android.permission.REQUEST_INSTALL_PACKAGES")) {
  manifest = manifest.replace(/<application\b/, `    ${installPerm}\n\n    <application`);
}

const providerBlock = `        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.updateprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/update_file_paths" />
        </provider>`;

if (!manifest.includes("${applicationId}.updateprovider")) {
  manifest = manifest.replace(/<\/application>/, `${providerBlock}\n    </application>`);
}
fs.writeFileSync(manifestPath, manifest, "utf8");
console.log("Patched", manifestPath);

// 3. Find and patch MainActivity.kt (white status bar icons + safe APK installer bridge)
function findMainActivity(dir) {
  if (!fs.existsSync(dir)) return null;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findMainActivity(full);
      if (found) return found;
    } else if (entry.name === "MainActivity.kt") {
      return full;
    }
  }
  return null;
}

const mainActivityPath = findMainActivity(javaDir);
if (!mainActivityPath) {
  console.error("MainActivity.kt not found under", javaDir);
  process.exit(1);
}

const origKt = fs.readFileSync(mainActivityPath, "utf8");
const pkgMatch = origKt.match(/^package\s+([^\s]+)/m);
const pkgName = pkgMatch ? pkgMatch[1] : "dev.example.deepbridge";

const patchedKt = `package ${pkgName}

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.FileProvider
import androidx.core.view.WindowInsetsControllerCompat
import java.io.File

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    WindowInsetsControllerCompat(window, window.decorView).isAppearanceLightStatusBars = false
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.addJavascriptInterface(AndroidUpdateBridge(this), "__DEEP_BRIDGE_ANDROID__")
  }
}

class AndroidUpdateBridge(private val activity: MainActivity) {
  @JavascriptInterface
  fun installApk(rawPath: String): String {
    return try {
      val updatesRoot = File(activity.cacheDir, "updates").canonicalFile
      val target = File(rawPath).canonicalFile
      if (!target.exists() || !target.isFile || !target.name.endsWith(".apk", ignoreCase = true)) {
        return "ERROR:invalid_apk_file"
      }
      if (!target.path.startsWith(updatesRoot.path + File.separator)) {
        return "ERROR:path_outside_updates_dir"
      }

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !activity.packageManager.canRequestPackageInstalls()) {
        val settingsIntent = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:\${activity.packageName}")
        ).apply {
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        activity.startActivity(settingsIntent)
        return "NEED_PERMISSION"
      }

      val uri = FileProvider.getUriForFile(
        activity,
        "\${activity.packageName}.updateprovider",
        target
      )
      val installIntent = Intent(Intent.ACTION_VIEW).apply {
        setDataAndType(uri, "application/vnd.android.package-archive")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      activity.startActivity(installIntent)
      "OK"
    } catch (e: Exception) {
      "ERROR:\${e.message ?: "install_failed"}"
    }
  }
}
`;

fs.writeFileSync(mainActivityPath, patchedKt, "utf8");
console.log("Patched", mainActivityPath);
