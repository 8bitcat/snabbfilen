import Capacitor
import InAppReviewPlugin
import AppPlugin
import LocalNotificationsPlugin
import PushNotificationsPlugin
import SharePlugin
import CapacitorUpdaterPlugin
import NativePurchasesPlugin

// xtool länkar med lld och -dead_strip, som tar bort pluginklasserna: Capacitor hittar dem bara via namn
// (capacitor.config.json → packageClassList), så inget i koden pekar på dem. Den här listan håller dem kvar;
// AppDelegate rör den vid start (forbered.sh lägger in raden). Pixelcitys egen plugin (PixelPlugin: Game Center och
// köp från butikssidan) ligger i SceneDelegate.swift och registreras där, så den behöver inte stå här.
enum XtoolPluginer {
    static let klasser: [AnyClass] = [
        InAppReviewPlugin.self,
        AppPlugin.self,
        LocalNotificationsPlugin.self,
        PushNotificationsPlugin.self,
        SharePlugin.self,
        CapacitorUpdaterPlugin.self,
        NativePurchasesPlugin.self,
    ]
}
