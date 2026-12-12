import { Component, NgZone, ChangeDetectorRef } from '@angular/core';
import { AndroidFullScreen } from '@awesome-cordova-plugins/android-full-screen/ngx'
import { NavController } from '@ionic/angular';
import { PushnotificationService } from '../app/Services/push/pushnotification.service'
//RambabuP
import { Platform, AlertController } from '@ionic/angular';
//import { register } from 'swiper/element/bundle';
import { GeneralService } from './Services/Generalservice/generalservice.service';
import { Router, NavigationEnd, NavigationStart } from '@angular/router';
import { MenuController } from '@ionic/angular';
import { PermissionService } from './Services/permission/permission.service';
import { AndroidSettings, IOSSettings, NativeSettings } from 'capacitor-native-settings';
import { GeolocationserviceService } from './Services/locationservice/geolocationservice.service'
//register();
import { LanguageTranslatorService } from './Services/LanguageServices/language-translator.service'
import { App } from '@capacitor/app';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export interface AppUpdatePluginInterface {
  checkAndStartUpdate(): Promise<{
    status: string;
    availableVersionCode?: number;
    updateAvailability?: number;
    error?: string;
  }>;
  addListener?(
    eventName: string,
    listenerFunc: (data: any) => void
  ): Promise<any>;
  resetAutoUpdateDismissed?(): Promise<any>;
}

const AppUpdatePlugin = registerPlugin<AppUpdatePluginInterface>('AppUpdatePlugin');

//==============
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
})
export class AppComponent {
  UserDetails: any;
  UserDetails1: any;
  expiryCallstatus: any;
  Flag: any;
  ids: any = this.getSavedAccordionId();

  getSavedAccordionId(): any {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const saved = sessionStorage.getItem('side_menu_accordion_id');
        return saved !== null && saved !== undefined && saved !== '' ? Number(saved) : null;
      }
    } catch (e) {
      // ignore
    }
    return null;
  }
  currentLanguage = 'English';
  todaydate: any;
  WeeklyTimes2: any;
  expirystatus: any;
  expirydates: any;
  expiryNotificationstatus: any;
  expirySmsstatus: any;
  expiryEmailstatus: any;
  expiryWhatsappstatus: any;
  UnlimiteTimes: any;
  WeeklyTimes: any;
  MonthlyTimes: any;
  dailyTimes: any;
  onedayTimes: any;
  MonthlyTimes2: any; dailyTimes2: any; onedayTimes2: any;
  UnlimiteTimes2: any;
  Noticeids: any;
  Expirys: any;
  Expirydays1: any; Expirydays: any;
  Role: any;

  lastBackTime: number = 0;
  isExitAlertOpen: boolean = false;
  openedFromSideMenu: boolean = false;
  urlBeforeSideMenu: string = '/home';
  currentSideMenuTarget: string = '';
  showSplashScreen: boolean = true;
  splashFading: boolean = false;
  isNavigatingAway: boolean = false;
  Version: string = '';
  showUpdateModal: boolean = false;
  isUpdateMandatory: boolean = false;
  autoUpdateDismissed: boolean = false;
  installedVersion: string = '';
  latestVersion: string = '';
  isUpdating: boolean = false;
  updateReleaseNotes: string[] = [
    'Bug fixes and overall performance improvements',
    'Enhanced OTP auto-read & instant autofill verification',
    'Improved user interface styling, stability, and speed'
  ];
  constructor(private alertController: AlertController, private languageService: LanguageTranslatorService,
    private geolocationService: GeolocationserviceService, private permissionService: PermissionService, private androidFullScreen: AndroidFullScreen, public navCtrl: NavController,
    private menu: MenuController, private router: Router,
    private push: PushnotificationService, private platform: Platform, private general: GeneralService,
    private ngZone: NgZone, private cdr: ChangeDetectorRef) {
    this.androidFullScreen.isImmersiveModeSupported()
    //.then(() => this.androidFullScreen.immersiveMode())
    //.catch(err => console.log(err));
    this.initializeApp();
    this.initSplashScreen();
    this.Navigation();
    this.setupBackButtonHandler();

    this.push.addListeners();
    this.push.registerNotifications();
    this.push.getDeliveredNotifications();
    this.UserDetails1 = localStorage.getItem("UserDetails");
    this.UserDetails = JSON.parse(this.UserDetails1);

    this.Expirydays1 = localStorage.getItem("Expiry");
    this.Expirydays = JSON.parse(this.Expirydays1);
    if (this.Expirydays != null) {
      setInterval(() => {
        this.currentdate()

        // this.loadUserDetails();
      }, 10000);
    }
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        const targetUrl = (event.url || '').split(';')[0].split('?')[0];
        if (targetUrl === '/home' || targetUrl === '/') {
          const wasOpen = sessionStorage.getItem('side_menu_was_open') === 'true';
          if (wasOpen) {
            this.ids = this.getSavedAccordionId();
            this.openMenuInstant();
          }
        } else {
          this.closeMenuInstant();
        }
      } else if (event instanceof NavigationEnd) {
        const destUrl = (event.urlAfterRedirects || event.url || '').split(';')[0].split('?')[0];

        // If user navigated to a page from the side menu and has now come back
        if (this.openedFromSideMenu && this.currentSideMenuTarget && destUrl !== this.currentSideMenuTarget) {
          const originUrl = this.urlBeforeSideMenu || '/home';
          this.openedFromSideMenu = false;
          this.currentSideMenuTarget = '';

          // If the page navigated to /home but originated from another page, return to origin
          if (destUrl === '/home' && originUrl !== '/home') {
            this.navCtrl.navigateBack(originUrl);
          }
        }

        if (destUrl === '/home' || destUrl === '/') {
          const wasOpen = sessionStorage.getItem('side_menu_was_open') === 'true';
          if (wasOpen) {
            if (this.ids == null) {
              this.ids = this.getSavedAccordionId();
            }
            this.openMenuInstant();
          }
        } else {
          this.closeMenuInstant();
        }
      }
    });

  }
  activeMenu: string = 'settings';  // Set the default active menu

  toggleActive(menu: string) {
    this.activeMenu = this.activeMenu === menu ? '' : menu;
  }

  setupBackButtonHandler() {
    this.platform.ready().then(() => {
      this.platform.backButton.subscribeWithPriority(10, async () => {
        if (this.isExitAlertOpen) {
          return;
        }

        // If mandatory update is active, prevent back navigation and prompt to exit app
        if (this.showUpdateModal || this.isUpdateMandatory) {
          this.showExitConfirmAlert();
          return;
        }

        try {
          const isMenuOpen = await this.menu.isOpen();
          if (isMenuOpen) {
            await this.menu.close();
            return;
          }
        } catch (e) {
          // ignore menu check error
        }

        const currentUrl = (this.router.url || '').split(';')[0].split('?')[0];
        const isHomePage = currentUrl === '/home' || currentUrl === '/';

        if (isHomePage) {
          this.showExitConfirmAlert();
        } else {
          this.lastBackTime = 0;
          this.navCtrl.back();
        }
      });
    });
  }

  async showExitConfirmAlert() {
    if (this.isExitAlertOpen) return;
    this.isExitAlertOpen = true;

    const alert = await this.alertController.create({
      header: 'Exit App',
      message: 'Are you sure you want to close the app?',
      backdropDismiss: false,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          handler: () => {
            this.isExitAlertOpen = false;
            this.lastBackTime = 0;
          }
        },
        {
          text: 'Yes / Close',
          handler: () => {
            this.isExitAlertOpen = false;
            try {
              App.exitApp();
            } catch (e) {
              if ((navigator as any)['app']) {
                (navigator as any)['app'].exitApp();
              }
            }
          }
        }
      ]
    });

    alert.onDidDismiss().then(() => {
      this.isExitAlertOpen = false;
    });

    await alert.present();
  }

  async Logout() {
    const alert = await this.alertController.create({
      header: 'Confirm Logout',
      message: 'Are you sure you want to logout?',
      buttons: [
        {
          text: 'No',
          role: 'cancel'
        },
        {
          text: 'Yes',
          handler: () => {
            const apiUrl = localStorage.getItem('URL') || "https://letshelp.in/webservices/";
            localStorage.clear();
            sessionStorage.clear();
            localStorage.setItem('URL', apiUrl);
            this.navCtrl.navigateRoot('/login');
            window.location.reload();
          }
        }
      ]
    });
    await alert.present();
  }

  onMenuOpened() {
    try {
      sessionStorage.setItem('side_menu_was_open', 'true');
    } catch (e) { }
  }

  onMenuClosed() {
    if (!this.isNavigatingAway) {
      try {
        sessionStorage.setItem('side_menu_was_open', 'false');
      } catch (e) { }
    }
  }

  async openMenuInstant() {
    try {
      this.menu.enable(true, 'end');
      const menuEl = await this.menu.get('end');
      if (menuEl) {
        await menuEl.setOpen(true, false);
      } else {
        await this.menu.open('end');
      }
    } catch (e) {
      try {
        await this.menu.open('end');
      } catch (err) { }
    }
  }

  async closeMenuInstant() {
    try {
      const menuEl = await this.menu.get('end');
      if (menuEl) {
        await menuEl.setOpen(false, false);
      } else {
        await this.menu.close('end');
      }
    } catch (e) {
      try {
        await this.menu.close('end');
      } catch (err) { }
    }
  }

  navigateFromMenu(path: string) {
    if (this.showUpdateModal || this.isUpdateMandatory) return;
    if (!path) return;
    const currentUrl = (this.router.url || '').split(';')[0].split('?')[0];
    this.urlBeforeSideMenu = currentUrl || '/home';
    this.currentSideMenuTarget = path.split(';')[0].split('?')[0];
    this.openedFromSideMenu = true;
    this.isNavigatingAway = true;
    try {
      sessionStorage.setItem('side_menu_was_open', 'true');
      if (this.ids != null) {
        sessionStorage.setItem('side_menu_accordion_id', String(this.ids));
      }
    } catch (e) { }
    // Close menu instantly so destination page is displayed without side menu overlay
    this.closeMenuInstant();
    this.navCtrl.navigateForward(path);
    setTimeout(() => {
      this.isNavigatingAway = false;
    }, 400);
  }

  navigateTo(path: string) {
    this.navigateFromMenu(path);
  }
  opn(id: any) {
    this.ids = this.ids == id ? null : id;
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        if (this.ids != null) {
          sessionStorage.setItem('side_menu_accordion_id', String(this.ids));
        } else {
          sessionStorage.removeItem('side_menu_accordion_id');
        }
      }
    } catch (e) { }
  }
  ngOnInit() {
    if (this.ids == null) {
      this.ids = this.getSavedAccordionId();
    }
    this.languageService.initGoogleTranslate();

    this.languageService.languageChanged.subscribe((language: any) => {
      this.currentLanguage = language;

    });
    this.getRole();
  }

  async showLocationAlert() {
    // Step 1: Show a custom alert asking for location permission
    const alert = await this.alertController.create({
      header: 'Location Access Required',
      message: 'This app needs access to your location. Please enable location services to proceed.',
      buttons: [
        {
          text: 'Deny',
          role: 'cancel',
          handler: () => {
            console.log('Location permission denied');
            this.general.presentToast('You have denied location access. Some features may not work.');
          }
        },
        {
          text: 'Allow',
          handler: async () => {
            console.log('Location permission allowed');
            await this.checkLocationServices();
          }
        }
      ]
    });

    await alert.present();
  }
  async checkLocationServices() {
    try {
      const permissionStatus = await this.geolocationService.getCurrentLocation();
      if (!permissionStatus) {
        // Handle permission denied scenario, you can show an alert or a toast
        this.general.presentToast('Location services are required for this app. Please enable them in settings.');
      }
    } catch (error) {
      console.error('Error checking location services:', error);
      this.general.presentToast('An error occurred while checking location services.');
    }
  }


  Navigation() {
    this.platform.ready().then(() => {
      const storedUser = localStorage.getItem("UserDetails");
      const apiUrl = localStorage.getItem('URL') || "https://letshelp.in/webservices/";
      if (!storedUser || storedUser === 'undefined' || storedUser === 'null') {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('URL', apiUrl);
        this.navCtrl.navigateRoot('/login');
      } else {
        try {
          this.UserDetails = JSON.parse(storedUser);
          if (!this.UserDetails || !Array.isArray(this.UserDetails) || this.UserDetails.length === 0) {
            localStorage.clear();
            sessionStorage.clear();
            localStorage.setItem('URL', apiUrl);
            this.navCtrl.navigateRoot('/login');
          } else if (this.UserDetails[0].Status == false) {
            this.navCtrl.navigateRoot(['/registration', { RegFlag: 1 }]);
          } else {
            this.navCtrl.navigateRoot('/home');
          }
        } catch (e) {
          localStorage.clear();
          sessionStorage.clear();
          localStorage.setItem('URL', apiUrl);
          this.navCtrl.navigateRoot('/login');
        }
      }
    });
  }

  loadUserDetails() {
    let uploadFile = new FormData();
    uploadFile.append("Mobile", this.UserDetails[0].Phonenumber);
    var url = 'api/BG/checking_Mobile';
    this.general.PostData(url, uploadFile).subscribe((result: any) => {
      if (result != "NOTEXIST") {
        localStorage.setItem("UserDetails", JSON.stringify(result));
        // this.statusupdate();
      }
    })
  }

  statusupdate() {
    if (this.UserDetails[0].Status == false) {
      this.general.presentAlert("Alert", "Please activate the mail and proceed with the other operations in the application...");

    }
  }

  extractAndStoreReferralCode(urlString: string) {
    if (!urlString) return;
    try {
      let code = '';
      const match = urlString.match(/[?&](?:referral_code|ref|invite_code|code)=([^&#]+)/i);
      if (match && match[1]) {
        code = decodeURIComponent(match[1]);
      } else {
        const referrerMatch = urlString.match(/[?&]referrer=([^&#]+)/i);
        if (referrerMatch && referrerMatch[1]) {
          const decoded = decodeURIComponent(referrerMatch[1]);
          const subMatch = decoded.match(/referral_code=([^&]+)/i);
          code = subMatch && subMatch[1] ? decodeURIComponent(subMatch[1]) : decoded;
        }
      }

      if (code && code.trim()) {
        localStorage.setItem('pendingReferralCode', code.trim());
        sessionStorage.setItem('pendingReferralCode', code.trim());
        console.log('Saved pending referral code from URL:', code.trim());
      }
    } catch (e) {
      console.error('Error extracting referral code:', e);
    }
  }

  initializeApp() {
    this.platform.ready().then(() => {
      // Ensure dark mode is turned off by removing any dark mode classes
      document.body.classList.remove('dark');

      // Optionally, you can ensure that light mode styles are always applied
      document.body.style.setProperty('--ion-background-color', '#ffffff');
      document.body.style.setProperty('--ion-text-color', '#000000');
      // Ensure side menu is enabled and swipeable across all pages
      this.menu.enable(true, 'end');
      this.menu.swipeGesture(true, 'end');

      // Listen for Deep Links / App URL Open (Capacitor)
      try {
        App.addListener('appUrlOpen', (event: any) => {
          if (event?.url) {
            console.log('App opened with URL:', event.url);
            this.extractAndStoreReferralCode(event.url);
          }
        });
      } catch (e) {
        console.error('Error attaching appUrlOpen listener:', e);
      }

      // Check current window URL / referrer for referral parameters
      if (typeof window !== 'undefined' && window.location) {
        this.extractAndStoreReferralCode(window.location.href);
        if (document.referrer) {
          this.extractAndStoreReferralCode(document.referrer);
        }
      }

      // Listen for In-App update results (e.g. user cancelled, closed or missed Google Play prompt)
      try {
        if (AppUpdatePlugin && typeof (AppUpdatePlugin as any).addListener === 'function') {
          (AppUpdatePlugin as any).addListener('onUpdateResult', (data: any) => {
            console.log('AppUpdatePlugin -> onUpdateResult received:', data);
            if (data && (data.status === 'UPDATE_CANCELED' || data.status === 'UPDATE_FAILED' || data.status === 'UPDATE_NOT_COMPLETED')) {
              this.handleUpdateDismissed();
            }
          });
        }
      } catch (e) {
        console.warn('Could not attach AppUpdatePlugin listener:', e);
      }

      if (typeof window !== 'undefined') {
        window.addEventListener('appUpdateResult', (event: any) => {
          console.log('window -> appUpdateResult received:', event?.detail);
          const detail = event?.detail;
          if (detail && (detail.status === 'UPDATE_CANCELED' || detail.status === 'UPDATE_FAILED' || detail.status === 'UPDATE_NOT_COMPLETED')) {
            this.handleUpdateDismissed();
          }
        });
      }

      // Check app version and check for updates
      this.getAppVersion();

      // Listen for app resuming from background (e.g. after Google Play Store update)
      try {
        App.addListener('appStateChange', async (state: any) => {
          if (state && state.isActive && (this.isUpdating || this.showUpdateModal || this.isUpdateMandatory)) {
            await this.verifyUpdatedVersion();
          }
        });
      } catch (e) {
        console.error('Error attaching appStateChange listener:', e);
      }

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', async () => {
          if (!document.hidden && (this.isUpdating || this.showUpdateModal || this.isUpdateMandatory)) {
            await this.verifyUpdatedVersion();
          }
        });
      }
    });
  }

  handleUpdateDismissed() {
    this.ngZone.run(() => {
      console.log('AppUpdate -> Automatic update was cancelled or dismissed. Showing manual update screen.');
      this.autoUpdateDismissed = true;
      this.isUpdateMandatory = true;
      this.showSplashScreen = false;
      this.showUpdateModal = true;
      this.menu.enable(false, 'end');
      this.cdr.detectChanges();
    });
  }

  alrt() {
    if (this.UserDetails[0].Status == false) {
      //this.general.presentAlert("Alert", "Please activate the mail and proceed with the other operations in the application...");

    }
  }
  currentdate() {
    let start = new Date(); // Today's date
    let endDate = new Date(start);
    const todayDateOnly = new Date().toLocaleDateString('en-CA'); // Also gives "2025-04-21"
    this.todaydate = todayDateOnly

    console.log('dat', this.todaydate)
    // this.getstatus();
  }

  getRole() {
    var uploadfile = new FormData();
    uploadfile.append("Param1", this.UserDetails[0].RegId)
    uploadfile.append("Param2", '1')
    var url = "api/BG/Get_RoleforRolechange";
    this.general.PostData(url, uploadfile).subscribe((data: any) => {
      this.Role = data;
      // handle response here
    }, (error) => {
      console.error('Error fetching role:', error);
    });
  }

  initSplashScreen() {
    setTimeout(() => {
      this.splashFading = true;
      setTimeout(() => {
        this.showSplashScreen = false;
      }, 600);
    }, 2400);
  }

  /**
   * Navigate to social media profile.
   * On native mobile (Android/iOS), opens the installed app (via deep link or OS App/Universal Links)
   * and falls back to the mobile browser if the app is not installed.
   * On desktop/laptop or web browsers, opens the official page in a browser tab.
   */
  openSocialLink(platform: string, event?: Event) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const socialProfiles: Record<string, { appUrl?: string; webUrl: string }> = {
      facebook: {
        webUrl: 'https://www.facebook.com/people/Lets-Help-Fdn/61591979917716/'
      },
      instagram: {
        appUrl: 'instagram://user?username=letshelp_fdn',
        webUrl: 'https://www.instagram.com/letshelp_fdn?mdxt=N2F0NjFpNmdyaXZ4'
      },
      threads: {
        appUrl: 'barcelona://user?username=letshelp_fdn',
        webUrl: 'https://www.threads.com/@letshelp_fdn'
      },
      twitter: {
        appUrl: 'twitter://user?screen_name=letshelp_Fdn',
        webUrl: 'https://x.com/letshelp_Fdn'
      },
      linkedin: {
        webUrl: 'https://www.linkedin.com/company/letshelpfoundation/'
      },
      youtube: {
        webUrl: 'https://www.youtube.com/@LetsHelp_FdN'
      }
    };

    const target = socialProfiles[platform];
    if (!target) return;

    const isNativeMobile =
      Capacitor.isNativePlatform() ||
      this.platform.is('hybrid') ||
      this.platform.is('cordova') ||
      this.platform.is('capacitor');

    if (isNativeMobile) {
      if (!target.appUrl) {
        this.openExternalUrlNative(target.webUrl);
        return;
      }

      let appOpened = false;
      const markOpened = () => {
        if (document.hidden) {
          appOpened = true;
        }
      };

      document.addEventListener('visibilitychange', markOpened, { once: true });

      try {
        window.open(target.appUrl, '_system');
      } catch (e) {
        document.removeEventListener('visibilitychange', markOpened);
        this.openExternalUrlNative(target.webUrl);
        return;
      }

      setTimeout(() => {
        document.removeEventListener('visibilitychange', markOpened);
        if (!appOpened && !document.hidden) {
          this.openExternalUrlNative(target.webUrl);
        }
      }, 900);
    } else {
      window.open(target.webUrl, '_blank', 'noopener,noreferrer');
    }
  }

  private openExternalUrlNative(url: string) {
    try {
      window.open(url, '_system');
    } catch (e) {
      Browser.open({ url }).catch(() => {
        window.open(url, '_blank', 'noopener,noreferrer');
      });
    }
  }
  cleanVersionString(ver: any): string {
    if (ver === null || ver === undefined) return '';
    const str = String(ver).trim();
    // Look for semantic version pattern first: e.g. 9.1.4 or 10.0.0
    const semverMatch = str.match(/\b\d+(\.\d+)+\b/);
    if (semverMatch) {
      return semverMatch[0];
    }
    const generalMatch = str.match(/\d+/);
    return generalMatch ? generalMatch[0] : str;
  }

  compareVersions(v1: string, v2: string): number {
    const clean1 = this.cleanVersionString(v1);
    const clean2 = this.cleanVersionString(v2);
    if (!clean1 && !clean2) return 0;
    if (!clean1) return -1;
    if (!clean2) return 1;

    const p1 = clean1.split('.').map(p => parseInt(p, 10) || 0);
    const p2 = clean2.split('.').map(p => parseInt(p, 10) || 0);
    const maxLen = Math.max(p1.length, p2.length);

    for (let i = 0; i < maxLen; i++) {
      const num1 = p1[i] !== undefined ? p1[i] : 0;
      const num2 = p2[i] !== undefined ? p2[i] : 0;
      if (num1 < num2) return -1;
      if (num1 > num2) return 1;
    }
    return 0;
  }

  async checkGooglePlayAutoUpdate(): Promise<boolean> {
    if (this.autoUpdateDismissed) {
      console.log('AppUpdate -> Automatic update was previously dismissed in this session. Skipping auto-update.');
      return false;
    }
    if (!this.platform.is('capacitor') || !this.platform.is('android')) {
      return false;
    }
    try {
      const result = await AppUpdatePlugin.checkAndStartUpdate();
      console.log('AppUpdate -> Google Play In-App Update result:', result);
      if (result && (result.status === 'IN_APP_UPDATE_STARTED' || result.status === 'IN_APP_UPDATE_RESUMED')) {
        console.log('AppUpdate -> Google Play automatic in-app update initiated successfully.');
        return true;
      }
    } catch (err) {
      console.warn('AppUpdate -> Google Play In-App Update check error / not supported:', err);
    }
    return false;
  }

  async getAppVersion() {
    try {
      // 1. Fetch latest version info from API (so latestVersion & release notes are loaded)
      this.fetchAppVersionFromApi();

      // If user has already dismissed automatic update, do not show it again during this session!
      if (this.autoUpdateDismissed) {
        return;
      }

      // 2. Check Google Play In-App Automatic Update first on Android
      if (this.platform.is('capacitor') || this.platform.is('android')) {
        const autoUpdateStarted = await this.checkGooglePlayAutoUpdate();
        if (autoUpdateStarted) {
          // Automatic update is being handled natively by Google Play.
          // Keep manual update screen active underneath so if user cancels,
          // skips, misses or closes the Google Play prompt, access to the app remains blocked
          // and the Manual Update option is shown instead.
          this.ngZone.run(() => {
            this.isUpdateMandatory = true;
            this.showSplashScreen = false;
            this.showUpdateModal = true;
            this.menu.enable(false, 'end');
            this.cdr.detectChanges();
          });
          return;
        }
      }
    } catch (e) {
      console.warn('Google Play auto update check bypassed:', e);
    }
  }

  fetchAppVersionFromApi() {
    try {
      var url = "api/BG/BG_APPVersion";
      this.general.GetData(url).subscribe(async (data: any) => {
        this.Version = data;
        console.log('AppUpdate -> Raw Version API response:', data);

        // 1. Safely parse JSON if response is a string
        let rawData = data;
        if (typeof rawData === 'string') {
          try {
            const parsed = JSON.parse(rawData);
            if (parsed) rawData = parsed;
          } catch (e) {
            // Keep as string
          }
        }

        // 2. Extract VersionCode and release notes
        let verCode = '';
        let notes: string[] = [];

        if (Array.isArray(rawData) && rawData.length > 0) {
          const item = rawData[0];
          if (typeof item === 'object' && item !== null) {
            verCode = item.VersionCode || item.versionCode || item.versioncode || item.Version || item.version || item.VCode || '';
            const rawNotes = item.ReleaseNotes || item.Notes || item.Description || item.changes;
            if (rawNotes) {
              notes = Array.isArray(rawNotes) ? rawNotes : [rawNotes];
            }
          } else if (typeof item === 'string' || typeof item === 'number') {
            verCode = String(item);
          }
        } else if (typeof rawData === 'object' && rawData !== null) {
          verCode = rawData.VersionCode || rawData.versionCode || rawData.versioncode || rawData.Version || rawData.version || rawData.VCode || '';
          const rawNotes = rawData.ReleaseNotes || rawData.Notes || rawData.Description || rawData.changes;
          if (rawNotes) {
            notes = Array.isArray(rawNotes) ? rawNotes : [rawNotes];
          }
        } else if (typeof rawData === 'string' || typeof rawData === 'number') {
          verCode = String(rawData);
        }

        if (verCode) {
          this.latestVersion = this.cleanVersionString(verCode);
        }

        if (notes && notes.length > 0) {
          this.updateReleaseNotes = notes;
        }

        // 3. Retrieve currently installed app version
        try {
          const info = await App.getInfo();
          if (info && info.version) {
            this.installedVersion = this.cleanVersionString(info.version);
          }
        } catch (e) {
          console.warn('Error reading installed app info:', e);
        }

        console.log('AppUpdate -> Installed:', this.installedVersion, '| Latest from API:', this.latestVersion);

        // 4. Compare installed version with latest version and update UI inside NgZone
        this.ngZone.run(() => {
          if (this.latestVersion && this.installedVersion) {
            const cmp = this.compareVersions(this.installedVersion, this.latestVersion);
            console.log('AppUpdate -> compareVersions result (negative means update available):', cmp);
            if (cmp < 0) {
              this.isUpdateMandatory = true;
              this.showUpdateModal = true;
              this.showSplashScreen = false;
              this.menu.enable(false, 'end');
            } else {
              // If automatic update was NOT triggered by Google Play, allow normal app access
              if (!this.isUpdateMandatory) {
                this.showUpdateModal = false;
                this.menu.enable(true, 'end');
              }
            }
          }
          this.cdr.detectChanges();
        });
      }, (error) => {
        console.error('Error fetching app version:', error);
      });
    } catch (e) {
      console.log('Error', e);
    }
  }

  async verifyUpdatedVersion() {
    try {
      const info = await App.getInfo();
      if (info && info.version) {
        this.installedVersion = this.cleanVersionString(info.version);
        if (this.latestVersion && this.compareVersions(this.installedVersion, this.latestVersion) >= 0) {
          this.ngZone.run(() => {
            this.isUpdateMandatory = false;
            this.autoUpdateDismissed = false;
            this.showUpdateModal = false;
            this.menu.enable(true, 'end');
            this.cdr.detectChanges();
          });
          try {
            if (AppUpdatePlugin && typeof (AppUpdatePlugin as any).resetAutoUpdateDismissed === 'function') {
              (AppUpdatePlugin as any).resetAutoUpdateDismissed();
            }
          } catch (e) { }
          window.location.reload();
          return;
        }
      }
    } catch (e) {
      console.warn('Error verifying updated version:', e);
    }

    // If update is mandatory or auto update was already dismissed:
    // Keep user on the Mandatory Manual Update card!
    // Never re-trigger automatic update prompt!
    if (this.isUpdateMandatory || this.autoUpdateDismissed) {
      this.ngZone.run(() => {
        this.showUpdateModal = true;
        this.showSplashScreen = false;
        this.menu.enable(false, 'end');
        this.cdr.detectChanges();
      });
      return;
    }

    this.getAppVersion();
  }

  async openPlayStore() {
    this.isUpdating = true;
    const packageName = 'com.gg.Bloodgroup';
    const marketUrl = `market://details?id=${packageName}`;
    const webUrl = `https://play.google.com/store/apps/details?id=${packageName}`;

    try {
      if (this.platform.is('capacitor') || this.platform.is('android')) {
        window.open(marketUrl, '_system');
      } else {
        window.open(webUrl, '_system');
      }
    } catch (e) {
      window.open(webUrl, '_blank', 'noopener,noreferrer');
    }
  }
}

