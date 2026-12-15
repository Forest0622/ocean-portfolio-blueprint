import { MAX_DEPTH_METERS } from "@/lib/oceanDive";

export type ParsedSiteCommand =
  | { type: "set_locale"; locale: "en" | "zh" | "toggle" }
  | { type: "dive_depth"; meters: number; clamped: boolean }
  | { type: "auto_dive"; action: "start" | "stop" }
  | {
      type: "navigate_section";
      target: "#story" | "#projects" | "#now" | "#contact";
      labelZh: string;
      labelEn: string;
      depthLabel: string;
    }
  | {
      type: "music_control";
      action:
        | "play"
        | "pause"
        | "mute"
        | "unmute"
        | "volume_up"
        | "volume_down"
        | "set_volume";
      volume?: number;
    }
  | { type: "switch_terminal" }
  | { type: "open_palette" }
  | { type: "query_depth" }
  | { type: "clear_chat" }
  | { type: "help_commands" };

function stripEndPunct(text: string): string {
  return text.trim().replace(/[。！？!?.，,~～]+$/g, "").trim();
}

/**
 * Parses natural-language and slash site-control commands from the AI chat box.
 * Returns null for ordinary conversational questions so zero false triggers occur.
 */
export function parseSiteChatCommand(rawInput: string): ParsedSiteCommand | null {
  const trimmed = stripEndPunct(rawInput);
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();

  // Ordinary long conversational questions should go straight to the AI twin
  if (trimmed.length > 44 && !trimmed.startsWith("/")) {
    return null;
  }

  // 1. Help / discoverability
  if (
    /^\/?help$/i.test(lower) ||
    /^(?:支持哪些|有什么|查看|打开|显示)?(?:快捷)?(?:指令|命令|快捷操作)(?:列表|有哪些|怎么用)?$/.test(
      lower
    ) ||
    /^(?:你能控制网站吗|怎么控制网站|what commands|commands list|shortcuts)$/i.test(
      lower
    )
  ) {
    return { type: "help_commands" };
  }

  // 2. Clear chat
  if (
    /^\/?clear(?:\s+chat)?$/i.test(lower) ||
    /^(?:帮我|请)?(?:清空对话|清空聊天|清屏|清空记录|重新开始聊天)$/.test(lower)
  ) {
    return { type: "clear_chat" };
  }

  // 3. Global Command Palette
  if (
    /^\/?cmd$/i.test(lower) ||
    /^(?:open\s+)?command\s*palette$/i.test(lower) ||
    /^(?:打开|唤起|启动)?(?:命令面板|快捷菜单|全局搜索)$/.test(lower)
  ) {
    return { type: "open_palette" };
  }

  // 4. Switch to Interactive Shell / Terminal
  if (
    /^\/?terminal$/i.test(lower) ||
    /^(?:switch\s+to\s+|open\s+)?terminal$/i.test(lower) ||
    /^(?:请|帮我)?(?:切到|切换到|切换成|打开|进入)?(?:极客终端|终端模式|命令行模式|终端)$/.test(
      lower
    )
  ) {
    return { type: "switch_terminal" };
  }

  // 5. Query current ocean depth
  if (
    /^\/?where(?:\s+am\s+i)?$/i.test(lower) ||
    /^(?:current\s+depth|depth\??)$/i.test(lower) ||
    /^(?:现在|当前|目前)?(?:潜到)?(?:多少米|哪一层|深度是多少|深度|在哪[儿里]?|在多少米)$/.test(
      lower
    )
  ) {
    return { type: "query_depth" };
  }

  // 6. Language / Locale switching (strictly command-shaped; won't match "你英语怎么样")
  if (
    /^\/?(?:en|english|english\s+mode)$/i.test(lower) ||
    /^(?:switch|change|set)\s+(?:language\s+)?to\s+english$/i.test(lower) ||
    /^(?:use|enable)\s+english(?:\s+mode)?$/i.test(lower) ||
    /^(?:请|帮我)?(?:切换|切|换|转|改)(?:成|到|为)?(?:英文|英语)(?:模式|版|界面)?$/.test(
      lower
    ) ||
    /^(?:英文|英语)(?:模式|界面)$/.test(lower)
  ) {
    return { type: "set_locale", locale: "en" };
  }

  if (
    /^\/?(?:zh|cn|chinese|chinese\s+mode)$/i.test(lower) ||
    /^(?:switch|change|set)\s+(?:language\s+)?to\s+chinese$/i.test(lower) ||
    /^(?:use|enable)\s+chinese(?:\s+mode)?$/i.test(lower) ||
    /^(?:请|帮我)?(?:切换|切|换|转|改)(?:回|成|到|为)?中文(?:模式|版|界面)?$/.test(
      lower
    ) ||
    /^中文(?:模式|界面)$/.test(lower)
  ) {
    return { type: "set_locale", locale: "zh" };
  }

  if (
    /^\/?lang$/i.test(lower) ||
    /^(?:switch|toggle)\s+language$/i.test(lower) ||
    /^(?:请|帮我)?(?:切换语言|中英文切换|换个语言)$/.test(lower)
  ) {
    return { type: "set_locale", locale: "toggle" };
  }

  // 7. Auto-dive start / stop
  if (
    /^\/?dive$/i.test(lower) ||
    /^(?:start\s+)?auto\s*dive$/i.test(lower) ||
    /^(?:请|帮我)?(?:开始|开启)?(?:自动深潜|自动下潜|自动巡航|带我逛逛)$/.test(lower)
  ) {
    return { type: "auto_dive", action: "start" };
  }

  if (
    /^\/?stop$/i.test(lower) ||
    /^(?:stop|pause)\s+(?:auto\s*)?div(?:e|ing)$/i.test(lower) ||
    /^(?:停止|暂停)(?:自动)?(?:深潜|下潜|巡航)$/.test(lower) ||
    /^(?:停下来|别滑了)$/.test(lower)
  ) {
    return { type: "auto_dive", action: "stop" };
  }

  // 8. Ocean depth control (surface / seabed / exact meters)
  if (
    /^\/?surface$/i.test(lower) ||
    /^(?:back\s+to\s+(?:top|surface)|go\s+to\s+surface)$/i.test(lower) ||
    /^(?:帮我|请)?(?:回到海面|浮出水面|回到顶部|返回海面|上浮到海面|去海面)$/.test(
      lower
    )
  ) {
    return { type: "dive_depth", meters: 0, clamped: false };
  }

  if (
    /^\/?(?:bottom|abyss|seabed)$/i.test(lower) ||
    /^(?:dive|go)\s+to\s+(?:the\s+)?(?:bottom|seabed|abyss)$/i.test(lower) ||
    /^(?:帮我|带我|请)?(?:潜到海底|下潜到海底|潜入深渊|去最深处|到最深处|去深渊|到海底|潜到深海)$/.test(
      lower
    )
  ) {
    return { type: "dive_depth", meters: MAX_DEPTH_METERS, clamped: false };
  }

  const depthMatch =
    lower.match(/^\/depth\s+(\d{1,5})\s*(?:m|meters?)?$/i) ??
    lower.match(/^(?:dive|go|scroll)\s+(?:to\s+)?(\d{1,5})\s*(?:m|meters?)?$/i) ??
    lower.match(
      /^(?:请|帮我|带我)?(?:下?潜到|潜入|上浮到|回到|到达|调到|深度调到|跳到深度|去)\s*(\d{1,5})\s*(?:米|m)?$/i
    ) ??
    lower.match(/^(\d{1,5})\s*(?:米|m)$/i);

  if (depthMatch) {
    const rawMeters = Number(depthMatch[1]);
    if (Number.isFinite(rawMeters)) {
      const clampedMeters = Math.max(0, Math.min(MAX_DEPTH_METERS, Math.round(rawMeters)));
      return {
        type: "dive_depth",
        meters: clampedMeters,
        clamped: rawMeters !== clampedMeters,
      };
    }
  }

  // 9. Background Music & Volume control (won't match "你平时听什么歌")
  if (
    /^\/?play$/i.test(lower) ||
    /^(?:play\s+(?:the\s+)?(?:music|bgm|song))$/i.test(lower) ||
    /^(?:请|帮我)?(?:播放|打开|开启|继续播放)?(?:背景音乐|音乐|bgm|歌)$/.test(lower) ||
    /^(?:放歌|放音乐|放bgm)$/.test(lower)
  ) {
    return { type: "music_control", action: "play" };
  }

  if (
    /^\/?pause$/i.test(lower) ||
    /^(?:pause|stop)\s+(?:the\s+)?(?:music|bgm|song)$/i.test(lower) ||
    /^(?:请|帮我)?(?:暂停|关掉|关闭|停止|停掉)(?:背景音乐|音乐|bgm)$/.test(lower) ||
    /^(?:关音乐|关bgm|别放歌了)$/.test(lower)
  ) {
    return { type: "music_control", action: "pause" };
  }

  if (
    /^\/?unmute$/i.test(lower) ||
    /^(?:取消静音|恢复声音|开启声音)$/.test(lower)
  ) {
    return { type: "music_control", action: "unmute" };
  }

  if (/^\/?mute$/i.test(lower) || /^(?:请|帮我)?静音$/.test(lower)) {
    return { type: "music_control", action: "mute" };
  }

  const volSetMatch =
    lower.match(/^\/(?:vol|volume)\s+(\d{1,3})\s*%?$/i) ??
    lower.match(/^(?:音量|声音)(?:调到|设为|开到|调成|改成|放到)?\s*(\d{1,3})\s*%?$/) ??
    lower.match(/^(?:set\s+)?(?:volume|vol)\s+(?:to\s+)?(\d{1,3})\s*%?$/i);
  if (volSetMatch) {
    const pct = Math.max(0, Math.min(100, Number(volSetMatch[1])));
    return {
      type: "music_control",
      action: "set_volume",
      volume: pct / 100,
    };
  }

  if (
    /^(?:volume\s+up|louder)$/i.test(lower) ||
    /^(?:(?:音量|声音)(?:大|开大|调大|高)(?:一点|些)?|调大音量)$/.test(lower)
  ) {
    return { type: "music_control", action: "volume_up" };
  }

  if (
    /^(?:volume\s+down|quieter)$/i.test(lower) ||
    /^(?:(?:音量|声音)(?:小|关小|调小|低)(?:一点|些)?|调小音量|太吵了)$/.test(lower)
  ) {
    return { type: "music_control", action: "volume_down" };
  }

  // 10. Section Navigation (direct slash commands + explicit navigation phrasing)
  if (/^\/(?:story|about)$/i.test(lower)) {
    return {
      type: "navigate_section",
      target: "#story",
      labelZh: "02 / 透光浅域（关于与技术栈）",
      labelEn: "02 / Shallows (Story & Stack)",
      depthLabel: "0400M",
    };
  }
  if (/^\/(?:projects|builds)$/i.test(lower)) {
    return {
      type: "navigate_section",
      target: "#projects",
      labelZh: "04 / 蔚蓝中层（开源作品集）",
      labelEn: "04 / Midwater (Projects)",
      depthLabel: "0900M",
    };
  }
  if (/^\/(?:now|offduty)$/i.test(lower)) {
    return {
      type: "navigate_section",
      target: "#now",
      labelZh: "07 / 深海之境（此刻与 OFF-DUTY）",
      labelEn: "07 / Seabed (Now & Off-Duty)",
      depthLabel: "1850M",
    };
  }
  if (/^\/(?:contact|message)$/i.test(lower)) {
    return {
      type: "navigate_section",
      target: "#contact",
      labelZh: "07 / 深海之境（深海来信留言板）",
      labelEn: "07 / Seabed (Contact Form)",
      depthLabel: "2000M",
    };
  }

  const navMatch =
    lower.match(
      /^(?:请|帮我)?(?:带我去|跳到|跳转到|滑到|滚到|前往|去看看|打开|去)\s*(.+)$/
    ) ??
    lower.match(
      /^(?:go\s+to|jump\s+to|take\s+me\s+to|scroll\s+to|open)\s+(.+)$/i
    );

  if (navMatch) {
    const dest = navMatch[1].trim();
    if (/^(?:关于|故事|个人简介|浅海|story|about)(?:区|页|板块)?$/i.test(dest)) {
      return {
        type: "navigate_section",
        target: "#story",
        labelZh: "02 / 透光浅域（关于与技术栈）",
        labelEn: "02 / Shallows (Story & Stack)",
        depthLabel: "0400M",
      };
    }
    if (/^(?:作品|项目|开源|仓库|github|projects?|builds?)(?:区|页|板块)?$/i.test(dest)) {
      return {
        type: "navigate_section",
        target: "#projects",
        labelZh: "04 / 蔚蓝中层（开源作品集）",
        labelEn: "04 / Midwater (Projects)",
        depthLabel: "0900M",
      };
    }
    if (
      /^(?:此刻|游戏|生活|娱乐|瓦罗兰特|off-?duty|now|steam|gaming)(?:区|页|板块)?$/i.test(
        dest
      )
    ) {
      return {
        type: "navigate_section",
        target: "#now",
        labelZh: "07 / 深海之境（此刻与 OFF-DUTY）",
        labelEn: "07 / Seabed (Now & Off-Duty)",
        depthLabel: "1850M",
      };
    }
    if (
      /^(?:联系|留言|留言板|深海来信|联系表单|contact|message)(?:区|页|板块)?$/i.test(
        dest
      )
    ) {
      return {
        type: "navigate_section",
        target: "#contact",
        labelZh: "07 / 深海之境（深海来信留言板）",
        labelEn: "07 / Seabed (Contact Form)",
        depthLabel: "2000M",
      };
    }
  }

  return null;
}

export function formatCommandHelpReply(locale: "zh" | "en"): string {
  if (locale === "en") {
    return [
      "Type `/` (or click the `/` button) to open the **Slash Skills & Commands** menu, or send natural language directly (**0 Token** for site controls):",
      "• **Language**: `/en`, `/zh`, `/lang`, or `switch to english`",
      "• **Ocean Depth**: `/depth 800`, `/surface`, `/bottom`, `/dive`, `/stop`, `/where`",
      "• **Navigate Sections**: `/story`, `/projects`, `/now`, `/contact`",
      "• **AI Skills**: `/intro`, `/esp32`, `/stack`, `/games`",
      "• **Music & UI**: `/play`, `/pause`, `/mute`, `/vol 40`, `/terminal`, `/cmd`, `/clear`",
    ].join("\n");
  }

  return [
    "在输入框输入 `/`（或点击左侧 `/` 按钮）即可呼出 **斜杠技能与指令面板**，站内控制全部 **0 Token 秒执行**：",
    "• **切换语言**：`/en` / `/zh` / `/lang`（或直接说 `切英文`）",
    "• **深潜控制**：`/depth 800` / `/surface` / `/bottom` / `/dive` / `/stop` / `/where`",
    "• **直达海域**：`/story` / `/projects` / `/now` / `/contact`",
    "• **AI 技能**：`/intro`（简介） / `/esp32`（语音终端） / `/stack`（Agent 工作流） / `/games`（游戏生活）",
    "• **音乐与工具**：`/play` / `/pause` / `/mute` / `/vol 40` / `/terminal` / `/cmd` / `/clear`",
  ].join("\n");
}

export type SlashCommandCategory = "control" | "navigate" | "skill" | "tool";

export type SlashCommandIcon =
  | "globe"
  | "compass"
  | "waves"
  | "arrow-down"
  | "arrow-up"
  | "music"
  | "volume"
  | "terminal"
  | "command"
  | "map-pin"
  | "trash"
  | "help"
  | "sparkles"
  | "cpu"
  | "layers"
  | "gamepad"
  | "folder"
  | "user"
  | "mail";

export interface SlashCommandDef {
  id: string;
  command: string;
  aliases?: string[];
  category: SlashCommandCategory;
  icon: SlashCommandIcon;
  labelZh: string;
  labelEn: string;
  descZh: string;
  descEn: string;
  argPlaceholderZh?: string;
  argPlaceholderEn?: string;
  requiresArg?: boolean;
  skillPromptZh?: string;
  skillPromptEn?: string;
  keywords?: string[];
}

const SLASH_SKILLS: SlashCommandDef[] = [
  {
    id: "skill-intro",
    command: "/intro",
    category: "skill",
    icon: "sparkles",
    labelZh: "快速了解 Caelsen",
    labelEn: "Quick Intro to Caelsen",
    descZh: "让 AI 总结背景、核心技术栈与代表作",
    descEn: "Summarize background, core stack & signature builds",
    skillPromptZh: "用简洁清晰的方式介绍一下 Caelsen 的背景、核心技术栈和代表项目",
    skillPromptEn: "Give me a concise intro to Caelsen's background, core stack, and signature builds",
    keywords: ["intro", "about", "bio", "简介", "介绍", "caelsen"],
  },
  {
    id: "skill-esp32",
    command: "/esp32",
    category: "skill",
    icon: "cpu",
    labelZh: "ESP32-S3 语音终端",
    labelEn: "ESP32-S3 Voice Terminal",
    descZh: "深入硬件架构、ES8388 音频链路与端云协同",
    descEn: "Hardware architecture, audio pipeline & edge-cloud sync",
    skillPromptZh: "详细聊聊你的 ESP32-S3 语音硬件终端架构、音频链路和软硬件协同设计",
    skillPromptEn: "Walk me through your ESP32-S3 voice terminal architecture and hardware-software pipeline",
    keywords: ["esp32", "hardware", "voice", "audio", "硬件", "语音", "终端"],
  },
  {
    id: "skill-stack",
    command: "/stack",
    category: "skill",
    icon: "layers",
    labelZh: "AI Agent 编排工作流",
    labelEn: "AI Agent Workflow",
    descZh: "了解如何用多 Agent 协作推进全栈与硬件研发",
    descEn: "How AI agents power full-stack & hardware engineering",
    skillPromptZh: "你平时怎么用 AI Agent 编排工作流来做全栈开发和硬件项目？",
    skillPromptEn: "How do you orchestrate AI agents across your full-stack and hardware workflow?",
    keywords: ["stack", "agent", "workflow", "ai", "工作流", "技术栈", "编排"],
  },
  {
    id: "skill-games",
    command: "/games",
    category: "skill",
    icon: "gamepad",
    labelZh: "代码之外的游戏与生活",
    labelEn: "Off-Duty & Gaming",
    descZh: "聊聊 VALORANT、PUBG 与日常折腾",
    descEn: "VALORANT, PUBG & what Caelsen tinkers with off-duty",
    skillPromptZh: "聊聊代码之外的你：VALORANT、PUBG 或者最近在折腾什么好玩的",
    skillPromptEn: "Tell me about off-duty Caelsen — VALORANT, PUBG, or what you're tinkering with lately",
    keywords: ["games", "gaming", "valorant", "pubg", "offduty", "游戏", "生活"],
  },
];

export function getSlashCommands({
  locale,
  isPlaying,
}: {
  locale: "zh" | "en";
  isPlaying: boolean;
}): SlashCommandDef[] {
  const primaryLocale: SlashCommandDef =
    locale === "zh"
      ? {
          id: "ctrl-en",
          command: "/en",
          aliases: ["/english", "/lang"],
          category: "control",
          icon: "globe",
          labelZh: "切换英文模式",
          labelEn: "Switch to English",
          descZh: "全站界面即时切换为 English",
          descEn: "Switch the entire ocean interface to English",
          keywords: ["english", "lang", "locale", "英文", "英语", "语言"],
        }
      : {
          id: "ctrl-zh",
          command: "/zh",
          aliases: ["/cn", "/chinese", "/lang"],
          category: "control",
          icon: "globe",
          labelZh: "切换中文模式",
          labelEn: "Switch to Chinese",
          descZh: "全站界面即时切换为简体中文",
          descEn: "Switch the entire ocean interface to Chinese",
          keywords: ["chinese", "zh", "cn", "lang", "中文", "语言"],
        };

  const secondaryLocale: SlashCommandDef =
    locale === "zh"
      ? {
          id: "ctrl-zh",
          command: "/zh",
          aliases: ["/cn", "/chinese"],
          category: "control",
          icon: "globe",
          labelZh: "保持 / 切回中文",
          labelEn: "Switch to Chinese",
          descZh: "切回简体中文界面",
          descEn: "Switch interface to Chinese",
          keywords: ["chinese", "zh", "cn", "中文"],
        }
      : {
          id: "ctrl-en",
          command: "/en",
          aliases: ["/english"],
          category: "control",
          icon: "globe",
          labelZh: "保持 / 切回英文",
          labelEn: "Switch to English",
          descZh: "切换为英文界面",
          descEn: "Switch interface to English",
          keywords: ["english", "en", "英文"],
        };

  const primaryMusic: SlashCommandDef = isPlaying
    ? {
        id: "ctrl-pause",
        command: "/pause",
        category: "control",
        icon: "music",
        labelZh: "暂停背景音乐",
        labelEn: "Pause Music",
        descZh: "暂停当前播放的 Starboy 氛围音轨",
        descEn: "Pause the ambient Starboy track",
        keywords: ["music", "pause", "bgm", "音乐", "暂停"],
      }
    : {
        id: "ctrl-play",
        command: "/play",
        category: "control",
        icon: "music",
        labelZh: "播放背景音乐",
        labelEn: "Play Music",
        descZh: "开启 Starboy 深海氛围音轨",
        descEn: "Play the ambient Starboy track",
        keywords: ["music", "play", "bgm", "音乐", "播放"],
      };

  const secondaryMusic: SlashCommandDef = isPlaying
    ? {
        id: "ctrl-play",
        command: "/play",
        category: "control",
        icon: "music",
        labelZh: "继续播放音乐",
        labelEn: "Resume Music",
        descZh: "恢复播放 Starboy 背景音乐",
        descEn: "Resume the ambient track",
        keywords: ["music", "play", "bgm", "音乐", "播放"],
      }
    : {
        id: "ctrl-pause",
        command: "/pause",
        category: "control",
        icon: "music",
        labelZh: "暂停背景音乐",
        labelEn: "Pause Music",
        descZh: "暂停背景音乐",
        descEn: "Pause background music",
        keywords: ["music", "pause", "bgm", "音乐", "暂停"],
      };

  return [
    // Controls (0 Token)
    primaryLocale,
    primaryMusic,
    {
      id: "ctrl-dive",
      command: "/dive",
      category: "control",
      icon: "waves",
      labelZh: "自动深潜巡航",
      labelEn: "Start Auto-Dive",
      descZh: "开启电影级自动下潜浏览全站",
      descEn: "Engage smooth cinema auto-dive cruise",
      keywords: ["dive", "auto", "cruise", "深潜", "自动", "巡航"],
    },
    {
      id: "ctrl-stop",
      command: "/stop",
      category: "control",
      icon: "waves",
      labelZh: "暂停自动深潜",
      labelEn: "Stop Auto-Dive",
      descZh: "停留在当前海域深度",
      descEn: "Pause auto-dive and hold current depth",
      keywords: ["stop", "pause", "dive", "停止", "暂停", "深潜"],
    },
    {
      id: "ctrl-depth",
      command: "/depth",
      category: "control",
      icon: "arrow-down",
      labelZh: "下潜至指定深度",
      labelEn: "Dive to Depth",
      descZh: "输入米数（0–2000）精准潜航，如 /depth 800",
      descEn: "Cruise to exact meters (0–2000), e.g. /depth 800",
      argPlaceholderZh: "<米>",
      argPlaceholderEn: "<meters>",
      requiresArg: true,
      keywords: ["depth", "meters", "深度", "米", "下潜"],
    },
    {
      id: "ctrl-bottom",
      command: "/bottom",
      aliases: ["/seabed", "/abyss"],
      category: "control",
      icon: "arrow-down",
      labelZh: "潜入海底 2000M",
      labelEn: "Dive to Seabed 2000M",
      descZh: "一键平滑潜至最深海域",
      descEn: "Dive smoothly down to 2000M abyss",
      keywords: ["bottom", "seabed", "abyss", "2000", "海底", "深渊"],
    },
    {
      id: "ctrl-surface",
      command: "/surface",
      category: "control",
      icon: "arrow-up",
      labelZh: "回到海面 0000M",
      labelEn: "Return to Surface",
      descZh: "上浮返回顶部海面首屏",
      descEn: "Ascend back to 0000M sunlit surface",
      keywords: ["surface", "top", "海面", "顶部", "上浮"],
    },
    {
      id: "ctrl-vol",
      command: "/vol",
      aliases: ["/volume"],
      category: "control",
      icon: "volume",
      labelZh: "调节音乐音量",
      labelEn: "Set Music Volume",
      descZh: "输入 0–100 百分比，如 /vol 40",
      descEn: "Set volume 0–100%, e.g. /vol 40",
      argPlaceholderZh: "<0-100>",
      argPlaceholderEn: "<0-100>",
      requiresArg: true,
      keywords: ["vol", "volume", "音量", "声音"],
    },
    {
      id: "ctrl-mute",
      command: "/mute",
      aliases: ["/unmute"],
      category: "control",
      icon: "volume",
      labelZh: "静音背景音乐",
      labelEn: "Mute Audio",
      descZh: "立即静音（也支持 /unmute 恢复）",
      descEn: "Mute audio immediately (/unmute to restore)",
      keywords: ["mute", "unmute", "静音", "声音"],
    },
    secondaryLocale,
    secondaryMusic,

    // AI Skills
    ...SLASH_SKILLS,

    // Navigate (0 Token)
    {
      id: "nav-story",
      command: "/story",
      aliases: ["/about"],
      category: "navigate",
      icon: "user",
      labelZh: "02 / 关于与技术栈",
      labelEn: "02 / Story & Stack",
      descZh: "前往透光浅域 · 0400M",
      descEn: "Jump to Shallows · 0400M",
      keywords: ["story", "about", "关于", "技术栈", "0400"],
    },
    {
      id: "nav-projects",
      command: "/projects",
      aliases: ["/builds"],
      category: "navigate",
      icon: "folder",
      labelZh: "04 / 开源作品集",
      labelEn: "04 / Projects",
      descZh: "前往蔚蓝中层 3D 作品环 · 0900M",
      descEn: "Jump to Midwater 3D carousel · 0900M",
      keywords: ["projects", "builds", "github", "作品", "项目", "0900"],
    },
    {
      id: "nav-now",
      command: "/now",
      aliases: ["/offduty"],
      category: "navigate",
      icon: "compass",
      labelZh: "07 / 此刻与 OFF-DUTY",
      labelEn: "07 / Now & Off-Duty",
      descZh: "前往深海之境 · 1850M",
      descEn: "Jump to Seabed Now · 1850M",
      keywords: ["now", "offduty", "此刻", "游戏", "1850"],
    },
    {
      id: "nav-contact",
      command: "/contact",
      aliases: ["/message"],
      category: "navigate",
      icon: "mail",
      labelZh: "07 / 深海来信留言板",
      labelEn: "07 / Contact Form",
      descZh: "前往 2000M 联系表单与社交名片",
      descEn: "Jump to 2000M contact & links",
      keywords: ["contact", "message", "联系", "留言", "微信", "2000"],
    },

    // Tools (0 Token)
    {
      id: "tool-terminal",
      command: "/terminal",
      category: "tool",
      icon: "terminal",
      labelZh: "切换至极客终端",
      labelEn: "Interactive Shell",
      descZh: "切换到交互式命令行终端模式",
      descEn: "Switch console to interactive shell mode",
      keywords: ["terminal", "shell", "终端", "命令行"],
    },
    {
      id: "tool-cmd",
      command: "/cmd",
      category: "tool",
      icon: "command",
      labelZh: "打开全局命令面板",
      labelEn: "Command Palette (⌘K)",
      descZh: "唤起全站快捷搜索与导航面板",
      descEn: "Open the global ⌘K command palette",
      keywords: ["cmd", "command", "palette", "命令面板", "搜索"],
    },
    {
      id: "tool-where",
      command: "/where",
      category: "tool",
      icon: "map-pin",
      labelZh: "查询当前实时水深",
      labelEn: "Current Depth",
      descZh: "读取当前潜航水深坐标（0000M–2000M）",
      descEn: "Report current submarine depth telemetry",
      keywords: ["where", "depth", "水深", "深度", "位置"],
    },
    {
      id: "tool-clear",
      command: "/clear",
      category: "tool",
      icon: "trash",
      labelZh: "清空对话记录",
      labelEn: "Clear Chat",
      descZh: "重置当前 AI 对话列表",
      descEn: "Clear current conversation messages",
      keywords: ["clear", "reset", "清空", "清屏"],
    },
    {
      id: "tool-help",
      command: "/help",
      category: "tool",
      icon: "help",
      labelZh: "查看全部指令",
      labelEn: "Show All Commands",
      descZh: "在对话中输出完整指令速查",
      descEn: "Print full command cheat-sheet in chat",
      keywords: ["help", "commands", "帮助", "指令"],
    },
  ];
}

export function filterSlashCommands(
  commands: SlashCommandDef[],
  rawQuery: string
): SlashCommandDef[] {
  const q = rawQuery.trim().replace(/^\/+/, "").toLowerCase();
  if (!q) return commands;

  const scored: Array<{ cmd: SlashCommandDef; score: number }> = [];
  for (const cmd of commands) {
    const cmdName = cmd.command.slice(1).toLowerCase();
    const aliasNames = (cmd.aliases ?? []).map((a) => a.slice(1).toLowerCase());
    if (cmdName === q || aliasNames.includes(q)) {
      scored.push({ cmd, score: 0 });
      continue;
    }
    if (cmdName.startsWith(q) || aliasNames.some((a) => a.startsWith(q))) {
      scored.push({ cmd, score: 1 });
      continue;
    }
    if (cmdName.includes(q) || aliasNames.some((a) => a.includes(q))) {
      scored.push({ cmd, score: 2 });
      continue;
    }
    const haystack = [
      cmd.labelZh,
      cmd.labelEn,
      cmd.descZh,
      cmd.descEn,
      ...(cmd.keywords ?? []),
    ]
      .join(" ")
      .toLowerCase();
    if (haystack.includes(q)) {
      scored.push({ cmd, score: 3 });
    }
  }

  scored.sort((a, b) => a.score - b.score);
  return scored.map((entry) => entry.cmd);
}

export function resolveSlashSkillPrompt(
  rawInput: string,
  locale: "zh" | "en"
): { userMessage: string; apiPrompt: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed.startsWith("/")) return null;

  const spaceIdx = trimmed.search(/\s/);
  const cmdToken = (spaceIdx === -1 ? trimmed : trimmed.slice(0, spaceIdx)).toLowerCase();
  const extra = spaceIdx === -1 ? "" : trimmed.slice(spaceIdx + 1).trim();

  const skill = SLASH_SKILLS.find((s) => s.command.toLowerCase() === cmdToken);
  if (!skill) return null;

  const basePrompt =
    locale === "zh"
      ? (skill.skillPromptZh ?? skill.labelZh)
      : (skill.skillPromptEn ?? skill.labelEn);

  if (!extra) {
    return { userMessage: basePrompt, apiPrompt: basePrompt };
  }

  return {
    userMessage: trimmed,
    apiPrompt:
      locale === "zh"
        ? `${basePrompt}。补充重点：${extra}`
        : `${basePrompt}. Focus specifically on: ${extra}`,
  };
}
