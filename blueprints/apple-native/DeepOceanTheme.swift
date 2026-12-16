import SwiftUI
#if os(iOS)
import UIKit
#elseif os(macOS)
import AppKit
#endif

// MARK: - Deep-Ocean Monochrome Palette (aligned with Ocean Portfolio & Apple Weather)

enum DeepOceanPalette {
    static let abyssTop = Color(red: 0.016, green: 0.075, blue: 0.133)        // #041322
    static let abyssMid = Color(red: 0.035, green: 0.141, blue: 0.247)        // #09243F
    static let abyssBottom = Color(red: 0.020, green: 0.094, blue: 0.169)     // #05182B

    static let cardFill = Color(red: 0.051, green: 0.153, blue: 0.259).opacity(0.46)
    static let cardFillElevated = Color(red: 0.071, green: 0.200, blue: 0.329).opacity(0.58)
    static let inkPrimary = Color(red: 0.961, green: 0.980, blue: 1.000)      // #F5FAFF
    static let inkSecondary = Color(red: 0.816, green: 0.902, blue: 0.980).opacity(0.68)
    static let inkTertiary = Color(red: 0.690, green: 0.816, blue: 0.925).opacity(0.46)
    static let glacierAccent = Color(red: 0.490, green: 0.827, blue: 0.988)   // #7DD3FC (subtle highlights)
    static let sapphireAccent = Color(red: 0.133, green: 0.447, blue: 0.824)  // #2272D2 (crisp selection fill)
    static let glacierIce = Color(red: 0.878, green: 0.949, blue: 0.996)      // #E0F2FE
    static let healthyDot = Color(red: 0.290, green: 0.871, blue: 0.502)      // #4ADE80
    static let warningDot = Color(red: 0.984, green: 0.749, blue: 0.141)      // #FBBF24
    static let dangerTint = Color(red: 0.984, green: 0.443, blue: 0.522)      // #FB7185

    // Curated Deep-Ocean Bioluminescence & Sunset Surface Jewel Accents
    static let jewelCobalt = Color(red: 0.376, green: 0.647, blue: 0.980)     // #60A5FA 晴海蓝
    static let jewelSky = Color(red: 0.220, green: 0.741, blue: 0.973)        // #38BDF8 冰湖青
    static let jewelEmerald = Color(red: 0.204, green: 0.827, blue: 0.600)    // #34D399 翡翠海绿
    static let jewelAmber = Color(red: 0.984, green: 0.749, blue: 0.141)      // #FBBF24 日落琥珀
    static let jewelViolet = Color(red: 0.655, green: 0.545, blue: 0.980)     // #A78BFA 极光暮紫
    static let jewelCoral = Color(red: 0.984, green: 0.443, blue: 0.522)      // #FB7185 珊瑚绯红
}

// MARK: - Deep-Ocean Atmospheric Light Field (gives native Liquid Glass rich luminance to refract)

struct DeepOceanBackdrop: View {
    var body: some View {
        ZStack {
            LinearGradient(
                colors: [
                    DeepOceanPalette.abyssTop,
                    DeepOceanPalette.abyssMid,
                    DeepOceanPalette.abyssBottom,
                ],
                startPoint: .top,
                endPoint: .bottom
            )

            RadialGradient(
                colors: [
                    DeepOceanPalette.glacierAccent.opacity(0.24),
                    Color(red: 0.055, green: 0.455, blue: 0.722).opacity(0.10),
                    .clear,
                ],
                center: UnitPoint(x: 0.48, y: -0.06),
                startRadius: 10,
                endRadius: 520
            )

            // Whisper-warm golden sunset horizon glow echoing the 0m sunlit ocean surface
            RadialGradient(
                colors: [
                    Color(red: 0.992, green: 0.804, blue: 0.420).opacity(0.095),
                    DeepOceanPalette.glacierIce.opacity(0.08),
                    .clear,
                ],
                center: UnitPoint(x: 0.88, y: 0.14),
                startRadius: 10,
                endRadius: 460
            )

            RadialGradient(
                colors: [
                    Color(red: 0.055, green: 0.647, blue: 0.914).opacity(0.12),
                    Color(red: 0.435, green: 0.345, blue: 0.820).opacity(0.05),
                    .clear,
                ],
                center: UnitPoint(x: 0.12, y: 0.78),
                startRadius: 10,
                endRadius: 440
            )
        }
        .ignoresSafeArea()
    }
}

// MARK: - Layer 1: Quiet Apple Weather Content Module Card

struct DeepWeatherCardModifier: ViewModifier {
    var cornerRadius: CGFloat = 22
    var accentGlow: Color? = nil

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
        content
            .background(
                ZStack {
                    shape.fill(.ultraThinMaterial).opacity(0.45)
                    shape.fill(DeepOceanPalette.cardFill)
                    if let accentGlow {
                        RadialGradient(
                            colors: [
                                accentGlow.opacity(0.13),
                                accentGlow.opacity(0.03),
                                .clear,
                            ],
                            center: .topLeading,
                            startRadius: 4,
                            endRadius: 150
                        )
                    }
                }
            )
            .clipShape(shape)
            .overlay(
                shape
                    .strokeBorder(
                        LinearGradient(
                            colors: [
                                (accentGlow ?? DeepOceanPalette.glacierIce).opacity(accentGlow == nil ? 0.18 : 0.24),
                                DeepOceanPalette.glacierAccent.opacity(0.05),
                                Color.white.opacity(0.02),
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: 0.75
                    )
            )
            .shadow(color: Color.black.opacity(0.22), radius: 18, x: 0, y: 10)
    }
}

// MARK: - Layer 2: True Native Apple Liquid Glass Floating Surface (iOS 26+/macOS 26+ .glassEffect)

struct DeepLiquidGlassModifier<S: InsettableShape>: ViewModifier {
    let shape: S
    let interactive: Bool
    let tint: Color?

    func body(content: Content) -> some View {
        #if compiler(>=6.2)
        if #available(iOS 26.0, macOS 26.0, *) {
            content.glassEffect(resolvedGlass, in: shape)
        } else {
            fallbackView(content)
        }
        #else
        fallbackView(content)
        #endif
    }

    #if compiler(>=6.2)
    @available(iOS 26.0, macOS 26.0, *)
    private var resolvedGlass: Glass {
        var glass: Glass = .regular
        if let tint {
            glass = glass.tint(tint)
        }
        if interactive {
            glass = glass.interactive()
        }
        return glass
    }
    #endif

    @ViewBuilder
    private func fallbackView(_ content: Content) -> some View {
        content
            .background(.ultraThinMaterial, in: shape)
            .background(
                shape.fill(
                    LinearGradient(
                        colors: [
                            DeepOceanPalette.glacierIce.opacity(0.16),
                            DeepOceanPalette.abyssMid.opacity(0.42),
                            DeepOceanPalette.abyssBottom.opacity(0.56),
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                )
            )
            .overlay(
                shape.strokeBorder(
                    LinearGradient(
                        colors: [
                            Color.white.opacity(0.65),
                            DeepOceanPalette.glacierIce.opacity(0.22),
                            Color.white.opacity(0.04),
                            DeepOceanPalette.glacierAccent.opacity(0.22),
                            DeepOceanPalette.glacierIce.opacity(0.45),
                        ],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    lineWidth: 1
                )
            )
            .shadow(color: Color.black.opacity(0.36), radius: 22, x: 0, y: 12)
    }
}

/// Groups sibling Liquid Glass controls so Apple's native engine merges & morphs their optics.
struct DeepGlassGroup<Content: View>: View {
    var spacing: CGFloat = 12
    @ViewBuilder var content: () -> Content

    var body: some View {
        #if compiler(>=6.2)
        if #available(iOS 26.0, macOS 26.0, *) {
            GlassEffectContainer(spacing: spacing) {
                content()
            }
        } else {
            content()
        }
        #else
        content()
        #endif
    }
}

/// Apple Pro frameless hierarchical SF Symbol (zero colored square box clutter).
struct DeepGlassIconWell: View {
    let systemName: String
    var tint: Color = DeepOceanPalette.glacierAccent
    var jewelColor: Color? = nil
    var isActive: Bool = false

    var body: some View {
        let color = isActive ? DeepOceanPalette.glacierIce : (jewelColor ?? tint)
        Image(systemName: systemName)
            .font(.system(size: 16.5, weight: .semibold))
            .symbolRenderingMode(.hierarchical)
            .foregroundStyle(color)
            .frame(width: 24, height: 24, alignment: .center)
    }
}

/// Ocean depth spectrum colors strictly within the Caelsen ocean gradient (0m sunlit surface -> 2000m abyss).
enum OceanDepthSpectrum {
    static func color(for depthTag: String) -> Color {
        switch depthTag {
        case "0m":    return Color(red: 0.878, green: 0.949, blue: 0.996) // #E0F2FE 晨光冰白
        case "420m":  return Color(red: 0.490, green: 0.827, blue: 0.988) // #7DD3FC 浅海晴青
        case "900m":  return Color(red: 0.220, green: 0.741, blue: 0.973) // #38BDF8 蔚蓝中层
        case "1300m": return Color(red: 0.055, green: 0.545, blue: 0.855) // #0E8BDA 深海钴蓝
        case "1600m": return Color(red: 0.145, green: 0.388, blue: 0.820) // #2563D1 午夜深蓝
        default:      return Color(red: 0.275, green: 0.298, blue: 0.720) // #464CB8 渊底深靛
        }
    }
}

extension View {
    func deepWeatherCard(cornerRadius: CGFloat = 22, accentGlow: Color? = nil) -> some View {
        modifier(DeepWeatherCardModifier(cornerRadius: cornerRadius, accentGlow: accentGlow))
    }

    func deepLiquidGlass<S: InsettableShape>(
        in shape: S,
        interactive: Bool = true,
        tint: Color? = nil
    ) -> some View {
        modifier(DeepLiquidGlassModifier(shape: shape, interactive: interactive, tint: tint))
    }

    func deepLiquidGlassCapsule(interactive: Bool = true, tint: Color? = nil) -> some View {
        deepLiquidGlass(in: Capsule(), interactive: interactive, tint: tint)
    }

    @ViewBuilder
    func deepOceanFormSection() -> some View {
        #if os(iOS)
        self
            .listRowBackground(DeepOceanPalette.cardFill)
            .listRowSeparatorTint(DeepOceanPalette.glacierIce.opacity(0.12))
        #else
        self
        #endif
    }

    @ViewBuilder
    func deepTabBarMinimizeOnScroll() -> some View {
        #if os(iOS) && compiler(>=6.2)
        if #available(iOS 26.0, *) {
            self.tabBarMinimizeBehavior(.onScrollDown)
        } else {
            self
        }
        #else
        self
        #endif
    }
}

// MARK: - Platform Utilities (Haptics & Clipboard)

@MainActor
enum DeepHaptics {
    static func light() {
        #if os(iOS)
        let generator = UIImpactFeedbackGenerator(style: .light)
        generator.impactOccurred()
        #endif
    }

    static func success() {
        #if os(iOS)
        let generator = UINotificationFeedbackGenerator()
        generator.notificationOccurred(.success)
        #endif
    }

    static func warning() {
        #if os(iOS)
        let generator = UINotificationFeedbackGenerator()
        generator.notificationOccurred(.warning)
        #endif
    }
}

enum DeepClipboard {
    static func copy(_ text: String) {
        #if os(iOS)
        UIPasteboard.general.string = text
        #elseif os(macOS)
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(text, forType: .string)
        #endif
    }
}
