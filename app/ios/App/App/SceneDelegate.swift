import UIKit
import Capacitor
import GameKit
import StoreKit
import WebKit

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = PixelViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// Appens eget tillägg (1.7): Game Center och köp som startas på butikssidan i App Store. Det ligger här och inte i
// en egen fil, eftersom den här filen redan finns i Xcode-projektet. Spelet når det som Capacitor.Plugins.Pixel
// (js/core/gc.js och js/core/kop.js).
//
// Stats8Brygga (1.8, BESLUT.md 19 dec): JavaScript kan inte se om appen kommer från TestFlight eller App Store. Rotvyn
// läser kvittot och sätter window.STATS8_KANAL innan spelet laddas, så att TestFlight-testare och App Review inte räknas
// som App Store-spelare i stats.8bitcat.io (js/core/stats8.js läser värdet).
class PixelViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PixelPlugin())
        let kanal = Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt" ? "testflight" : "appstore"
        webView?.configuration.userContentController.addUserScript(WKUserScript(
            source: "window.STATS8_KANAL='\(kanal)';", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
}

@objc(PixelPlugin)
public class PixelPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "PixelPlugin"
    public let jsName = "Pixel"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "gcLogin", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gcPrestation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gcPoang", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "gcVisa", returnType: CAPPluginReturnPromise)
    ]

    private var gcStartad = false
    private var gcInloggning: UIViewController?
    private var gcVantar: [CAPPluginCall] = []

    override public func load() {
        // Ett framlyft köp på butikssidan: Apple öppnar appen och lämnar varan här. Spelet öppnar köprutan.
        if #available(iOS 16.4, *) {
            Task { [weak self] in
                for await intent in PurchaseIntent.intents {
                    let id = intent.product.id
                    await MainActor.run {
                        self?.notifyListeners("kopIntent", data: ["productId": id], retainUntilConsumed: true)
                    }
                }
            }
        }
    }

    private func svara() {
        let inne = GKLocalPlayer.local.isAuthenticated
        let namn = inne ? GKLocalPlayer.local.displayName : ""
        for c in gcVantar { c.resolve(["ok": inne, "namn": namn]) }
        gcVantar.removeAll()
    }

    // Tyst inloggning: Apples inloggningsruta sparas och visas först när spelaren själv trycker på Game Center.
    @objc func gcLogin(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if GKLocalPlayer.local.isAuthenticated {
                call.resolve(["ok": true, "namn": GKLocalPlayer.local.displayName])
                return
            }
            if self.gcStartad {
                call.resolve(["ok": false, "namn": ""])
                return
            }
            self.gcStartad = true
            self.gcVantar.append(call)
            GKLocalPlayer.local.authenticateHandler = { [weak self] vc, _ in
                DispatchQueue.main.async {
                    self?.gcInloggning = vc
                    self?.svara()
                }
            }
        }
    }

    @objc func gcPrestation(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated, let id = call.getString("id") else {
            call.resolve(["ok": false])
            return
        }
        let a = GKAchievement(identifier: id)
        a.percentComplete = min(100.0, max(0.0, call.getDouble("procent") ?? 100.0))
        a.showsCompletionBanner = true
        GKAchievement.report([a]) { fel in
            call.resolve(["ok": fel == nil])
        }
    }

    @objc func gcPoang(_ call: CAPPluginCall) {
        guard GKLocalPlayer.local.isAuthenticated, let id = call.getString("id") else {
            call.resolve(["ok": false])
            return
        }
        let varde = call.getInt("varde") ?? 0
        GKLeaderboard.submitScore(varde, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [id]) { fel in
            call.resolve(["ok": fel == nil])
        }
    }

    @objc func gcVisa(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let rot = self.bridge?.viewController else {
                call.resolve(["ok": false])
                return
            }
            if !GKLocalPlayer.local.isAuthenticated {
                if let vc = self.gcInloggning {
                    self.gcInloggning = nil
                    rot.present(vc, animated: true)
                } else if let url = URL(string: "gamecenter:") {
                    UIApplication.shared.open(url)
                }
                call.resolve(["ok": false])
                return
            }
            let vc = GKGameCenterViewController(state: .achievements)
            vc.gameCenterDelegate = self
            rot.present(vc, animated: true)
            call.resolve(["ok": true])
        }
    }

    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }
}
