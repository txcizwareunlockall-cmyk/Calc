// The bridge between a game and the phone: Google Play purchases and Google AdMob ads. make-app.mjs packs this into native.bundle.js.
import { AdMob, RewardAdPluginEvents as RW, InterstitialAdPluginEvents as IN, BannerAdPosition, BannerAdSize, AdmobConsentStatus } from '@capacitor-community/admob';
import { registerPlugin } from '@capacitor/core';
const CFG = window.APP_CONFIG, ID = CFG.ads, wait = ms => new Promise(r => setTimeout(r, ms));
let G = null, buying = null, live = new Map(), okAds = false, have = { rewarded: false, interstitial: false }, shown = false, want = false;
const load = async kind => { if (!okAds || have[kind]) return; try { kind === 'rewarded' ? await AdMob.prepareRewardVideoAd({ adId: ID.rewarded, isTesting: CFG.testAds }) : await AdMob.prepareInterstitial({ adId: ID.interstitial, isTesting: CFG.testAds }); have[kind] = true } catch (e) { setTimeout(() => load(kind), 45000) } };
const ads = {
  // Google's consent form first, then ads. Nothing loads if the player's choice doesn't allow it
  async init() { try { let c = await AdMob.requestConsentInfo(); if (c.isConsentFormAvailable && c.status === AdmobConsentStatus.REQUIRED) c = await AdMob.showConsentForm(); if (c.canRequestAds === false) return; await AdMob.initialize({ initializeForTesting: CFG.testAds, maxAdContentRating: CFG.maxAdRating || 'Teen' }); okAds = true; load('rewarded'); load('interstitial'); if (want) ads.banner(true) } catch (e) { console.warn('ads', e) } },
  ready: k => okAds && (k ? have[k] : true),
  async show(kind) { if (!have[kind]) return false; have[kind] = false; const rew = kind === 'rewarded', E = rew ? RW : IN, H = []; let earned = false;
    const over = new Promise(async res => { H.push(await AdMob.addListener(E.Dismissed, () => res(true))); H.push(await AdMob.addListener(E.FailedToShow, () => res(false))); if (rew) H.push(await AdMob.addListener(E.Rewarded, () => { earned = true })); try { rew ? await AdMob.showRewardVideoAd() : await AdMob.showInterstitial() } catch (e) { res(false) } });
    const ok = await over; await wait(150); H.forEach(h => h.remove()); load(kind); return rew ? earned : ok },
  async banner(on) { want = on; if (!okAds || on === shown) return; shown = on; try { if (on) { const b = document.getElementById('banner'), r = b && b.getBoundingClientRect(); await AdMob.showBanner({ adId: ID.banner, adSize: BannerAdSize.BANNER, position: BannerAdPosition.BOTTOM_CENTER, margin: Math.max(0, Math.round(innerHeight - (r && r.height ? r.bottom : innerHeight - (window.navH || 78)))), isTesting: CFG.testAds }) } else await AdMob.removeBanner() } catch (e) { shown = false } },
  async privacy() { try { await AdMob.showPrivacyOptionsForm() } catch (e) { } return true }
};
// Purchases. The game saves what was bought first, then the purchase is finished, so a crash can't lose it or pay it out twice
const store = {
  buy(id) { return new Promise(res => { const S = window.CdvPurchase && CdvPurchase.store, p = S && S.get(CFG.prefix + id), o = p && p.getOffer(); if (!o) return res({ status: 'failed' }); buying = { id, res: r => { if (buying && buying.id === id) buying = null; res(r) } }; o.order().then(e => { if (e) buying && buying.res({ status: e.code === CdvPurchase.ErrorCode.PAYMENT_CANCELLED ? 'cancelled' : 'failed' }) }) }) },
  finish(tx) { const t = live.get(tx); if (t) { live.delete(tx); t.finish() } },
  async restore() { const S = CdvPurchase.store; await S.restorePurchases(); await wait(800); return Object.keys(G.products).filter(id => G.products[id].once && S.owned(CFG.prefix + id)).map(id => ({ id, tx: 'restore-' + id })) }
};
document.addEventListener('deviceready', async () => { const { store: S, ProductType: P, Platform: F } = CdvPurchase; while (!G) await wait(50);
  S.register(Object.entries(G.products).map(([id, p]) => ({ id: CFG.prefix + id, type: p.sub ? P.PAID_SUBSCRIPTION : p.once ? P.NON_CONSUMABLE : P.CONSUMABLE, platform: F.GOOGLE_PLAY })));
  S.when().productUpdated(p => { const id = p.id.slice(CFG.prefix.length), o = p.getOffer(), f = o && o.pricingPhases[o.pricingPhases.length - 1]; if (G.products[id] && f) { G.products[id].price = f.price; G.refresh() } })
    .pending(t => { if (buying) buying.res({ status: 'pending' }) })
    .approved(t => { const tx = t.transactionId || t.purchaseId; live.set(tx, t); for (const q of t.products) { const id = q.id.slice(CFG.prefix.length); if (buying && buying.id === id) buying.res({ status: 'success', tx }); else { G.grant(id, tx); store.finish(tx) } } });
  // VIP lasts only while Google says the subscription is active
  const vip = () => { const on = Object.keys(G.products).some(id => G.products[id].sub && S.owned(CFG.prefix + id)); if (on || synced) G.vip(on) }; let synced = false; S.when().receiptsReady(() => { synced = true; vip() });
  await S.initialize([F.GOOGLE_PLAY]); document.addEventListener('resume', async () => { await S.update(); vip() }) });
// The phone's back button closes a pop-up or goes back a screen, like the browser version
const App = registerPlugin('App'); App.addListener('backButton', () => { const h = location.href; dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })) });
window.NativeApp = { ads, store, start(g) { G = g } };
