import { Component, OnInit, effect, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { QuestionBankService } from './core/services/question-bank.service';
import { StorageService } from './core/services/storage.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true">
            <span>OFPPT</span>
          </div>
          <div class="brand-text">
            <p class="brand-title">Préparation Examen</p>
            <p class="brand-subtitle">Promotion interne</p>
          </div>
        </div>

        <nav class="nav" aria-label="Navigation principale">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-link">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.8V21h13V9.8"/>
              </svg>
            </span>
            <span class="nav-label">Accueil</span>
          </a>
          <a routerLink="/entrainement" routerLinkActive="active" class="nav-link">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M4 6h10v12H4z"/><path d="M14 9h3l3 3v6h-6z"/><path d="M8 10h2v4"/>
              </svg>
            </span>
            <span class="nav-label">Entraînement</span>
          </a>
          <a routerLink="/examens" routerLinkActive="active" class="nav-link">
            <span class="nav-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>
              </svg>
            </span>
            <span class="nav-label">Examens</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <button class="theme-toggle" type="button" (click)="toggleDarkMode()" [attr.aria-pressed]="darkMode()">
            <span class="nav-icon" aria-hidden="true">
              @if (!darkMode()) {
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z"/>
                </svg>
              } @else {
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                  <circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8"/>
                </svg>
              }
            </span>
            <span class="nav-label">{{ darkMode() ? 'Mode clair' : 'Mode sombre' }}</span>
          </button>
          <p class="sidebar-note">Banque de questions locale</p>
        </div>
      </aside>

      <div class="main-wrap">
        <header class="mobile-header">
          <div class="mobile-brand">
            <span class="mobile-brand-mark">OFPPT</span>
            <span class="mobile-brand-title">Préparation Examen</span>
          </div>
          <button class="mobile-theme" type="button" (click)="toggleDarkMode()" [attr.aria-label]="darkMode() ? 'Activer le mode clair' : 'Activer le mode sombre'">
            @if (!darkMode()) {
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z"/>
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8"/>
              </svg>
            }
          </button>
        </header>

        <main class="main-content">
          <router-outlet />
        </main>

        <nav class="mobile-nav" aria-label="Navigation principale mobile">
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="mobile-nav-link">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.8V21h13V9.8"/>
            </svg>
            <span>Accueil</span>
          </a>
          <a routerLink="/entrainement" routerLinkActive="active" class="mobile-nav-link">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M4 6h10v12H4z"/><path d="M14 9h3l3 3v6h-6z"/><path d="M8 10h2v4"/>
            </svg>
            <span>Entraînement</span>
          </a>
          <a routerLink="/examens" routerLinkActive="active" class="mobile-nav-link">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>
            </svg>
            <span>Examens</span>
          </a>
        </nav>
      </div>
    </div>
  `,
  styles: [`
    .app-shell {
      min-height: 100vh;
      display: flex;
      background: var(--bg);
      color: var(--text);
    }
    .sidebar {
      width: 260px;
      flex: 0 0 260px;
      background: var(--sidebar-bg);
      border-right: 1px solid var(--border);
      padding: 28px 20px 20px;
      display: flex;
      flex-direction: column;
      position: sticky;
      top: 0;
      height: 100vh;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 4px 6px 28px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }
    .brand-mark {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--accent) 0%, #1a6b5c 100%);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.5px;
      flex-shrink: 0;
    }
    .brand-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--text);
      line-height: 1.2;
    }
    .brand-subtitle {
      margin: 4px 0 0;
      font-size: 12px;
      color: var(--muted);
    }
    .nav {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .nav-link, .theme-toggle {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 10px;
      color: var(--muted);
      text-decoration: none;
      font-size: 14px;
      font-weight: 500;
      transition: background-color 0.18s ease, color 0.18s ease;
      border: none;
      background: transparent;
      width: 100%;
      cursor: pointer;
      text-align: left;
      font-family: inherit;
    }
    .nav-link:hover, .theme-toggle:hover {
      background: var(--hover);
      color: var(--text);
    }
    .nav-link.active {
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 600;
    }
    .nav-icon { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; }
    .sidebar-footer {
      margin-top: auto;
      padding-top: 20px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sidebar-note {
      margin: 6px 14px 0;
      font-size: 11px;
      color: var(--muted);
      line-height: 1.5;
    }
    .main-wrap {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .mobile-header { display: none; }
    .mobile-nav { display: none; }
    .main-content {
      flex: 1;
      padding: 40px 40px 48px;
      max-width: 1320px;
      width: 100%;
      margin: 0 auto;
    }

    @media (max-width: 900px) {
      .sidebar { display: none; }
      .mobile-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 20px;
        background: var(--sidebar-bg);
        border-bottom: 1px solid var(--border);
        position: sticky;
        top: 0;
        z-index: 20;
      }
      .mobile-brand { display: flex; align-items: center; gap: 10px; }
      .mobile-brand-mark {
        background: var(--accent);
        color: #fff;
        font-size: 9px;
        font-weight: 800;
        padding: 6px 7px;
        border-radius: 8px;
        letter-spacing: 0.4px;
      }
      .mobile-brand-title { font-size: 14px; font-weight: 700; color: var(--text); }
      .mobile-theme {
        background: transparent;
        border: 1px solid var(--border);
        color: var(--muted);
        width: 40px;
        height: 40px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .main-content {
        padding: 24px 16px 96px;
      }
      .mobile-nav {
        display: flex;
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        background: var(--sidebar-bg);
        border-top: 1px solid var(--border);
        padding: 8px 8px calc(8px + env(safe-area-inset-bottom));
        z-index: 30;
        justify-content: space-around;
        gap: 4px;
      }
      .mobile-nav-link {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 8px 10px;
        border-radius: 10px;
        color: var(--muted);
        text-decoration: none;
        font-size: 11px;
        font-weight: 500;
        min-width: 76px;
      }
      .mobile-nav-link.active {
        color: var(--accent);
        background: var(--accent-soft);
      }
    }
  `]
})
export class AppComponent implements OnInit {
  darkMode = signal(false);

  constructor(
    private bank: QuestionBankService,
    private storage: StorageService
  ) {
    // apply theme early
    const settings = this.storage.loadSettings();
    this.darkMode.set(settings.darkMode);
    this.applyTheme(settings.darkMode);
  }

  ngOnInit(): void {
    this.bank.load();
  }

  toggleDarkMode(): void {
    const next = !this.darkMode();
    this.darkMode.set(next);
    this.storage.updateSettings({ darkMode: next });
    this.applyTheme(next);
  }

  private applyTheme(dark: boolean): void {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }
}

