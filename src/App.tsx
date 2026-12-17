import {
  BookOpen,
  Briefcase,
  Feather,
  FileEdit,
  FolderOpen,
  Globe,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  SearchCheck,
  Settings,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  User,
  Wand2,
  WifiOff,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { ChatAssistantView } from './components/ChatAssistantView';
import { DashboardHome } from './components/DashboardHome';
import { DocumentsView } from './components/DocumentsView';
import { EditorView } from './components/EditorView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FavoritesView } from './components/FavoritesView';
import { HistoryView } from './components/HistoryView';
import { ImageStudioView } from './components/ImageStudioView';
import { LongFormWizard } from './components/LongFormWizard';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SeoWorkspace } from './components/SeoWorkspace';
import { SettingsView } from './components/SettingsView';
import { ToolWorkspace } from './components/ToolWorkspace';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import type { NavSection } from './types/writecraft';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'ai-writer', label: 'AI Writer', icon: Wand2 },
  { id: 'chat', label: 'AI Chat Assistant', icon: MessageSquare },
  { id: 'longform', label: 'Blog & Article Writer', icon: BookOpen },
  { id: 'social', label: 'Social Media Content', icon: Share2 },
  { id: 'marketing', label: 'Marketing & Advertising', icon: Megaphone },
  { id: 'website', label: 'Website Copy', icon: Globe },
  { id: 'seo', label: 'SEO Tools', icon: SearchCheck },
  { id: 'ecommerce', label: 'eCommerce Content', icon: ShoppingBag },
  { id: 'business', label: 'Business Writing', icon: Briefcase },
  { id: 'creative', label: 'Creative Writing', icon: Feather },
  { id: 'improvement', label: 'Writing Improvement', icon: Sparkles },
  { id: 'image-gen', label: 'AI Image Generator', icon: ImageIcon },
  { id: 'documents', label: 'My Documents', icon: FolderOpen },
  { id: 'favorites', label: 'Favorites', icon: Star },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const WriteCraftShell: React.FC = () => {
  const {
    user,
    isOnline,
    syncMessage,
    activeNav,
    setActiveNav,
    activeDocumentId,
    settings,
    updateSettings,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handleNavSelect = (nav: NavSection) => {
    setActiveNav(nav);
    setMobileMenuOpen(false);
  };

  const activeNavLabel =
    activeNav === 'editor'
      ? 'Document Editor'
      : NAV_ITEMS.find((n) => n.id === activeNav)?.label || 'Dashboard';

  const renderMainContent = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardHome />;
      case 'ai-writer':
        return <ToolWorkspace initialCategory="all" />;
      case 'chat':
        return <ChatAssistantView />;
      case 'longform':
        return <LongFormWizard />;
      case 'social':
        return <ToolWorkspace initialCategory="social" />;
      case 'marketing':
        return <ToolWorkspace initialCategory="marketing" />;
      case 'website':
        return <ToolWorkspace initialCategory="website-seo" />;
      case 'seo':
        return <SeoWorkspace />;
      case 'ecommerce':
        return <ToolWorkspace initialCategory="ecommerce" />;
      case 'business':
        return <ToolWorkspace initialCategory="business" />;
      case 'creative':
        return <ToolWorkspace initialCategory="creative" />;
      case 'improvement':
        return <ToolWorkspace initialCategory="improvement" />;
      case 'image-gen':
        return <ImageStudioView />;
      case 'documents':
        return <DocumentsView />;
      case 'favorites':
        return <FavoritesView />;
      case 'history':
        return <HistoryView />;
      case 'settings':
        return <SettingsView onOpenAuth={() => setAuthModalOpen(true)} />;
      case 'editor':
        return <EditorView />;
      default:
        return <DashboardHome />;
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => handleNavSelect('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <img src="/icon.svg" alt="WriteCraft AI" className="w-7 h-7 rounded-lg shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            WriteCraft AI
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1 text-slate-400 hover:text-slate-700"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Primary Navigation">
        {activeDocumentId && (
          <button
            type="button"
            onClick={() => handleNavSelect('editor')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors mb-2 ${
              activeNav === 'editor'
                ? 'bg-indigo-700 text-white'
                : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-950'
            }`}
          >
            <FileEdit className="w-4 h-4 shrink-0" />
            <span className="truncate">Active Editor</span>
          </button>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavSelect(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors ${
                isActive
                  ? 'bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={settings.displayName}
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
              <User className="w-3.5 h-3.5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
              {user ? settings.displayName : 'Sign In / Sync'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user ? (user.emailVerified ? 'Cloud Sync On' : 'Verify Email') : 'Local Drafts'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-4 sm:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">WriteCraft AI</span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton variant="topbar" />

            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              aria-label="Toggle light or dark mode"
              title="Toggle theme"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {!user && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Connectivity & Sync Banners */}
        {!isOnline && (
          <div className="px-4 sm:px-6 py-2.5 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              Offline mode active — your drafts are saved locally in IndexedDB and will sync when
              reconnected. AI content generation requires an active internet connection.
            </span>
          </div>
        )}

        {syncMessage && (
          <div className="px-4 sm:px-6 py-2 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200">
            {syncMessage}
          </div>
        )}

        {user && !user.emailVerified && (
          <div className="px-4 sm:px-6 py-2 bg-amber-50/80 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-4">
            <span>
              Please verify your email address ({user.email}) to activate cloud Firestore sync. Local
              drafts remain active.
            </span>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="font-semibold underline whitespace-nowrap shrink-0"
            >
              Verify Account
            </button>
          </div>
        )}

        {/* Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{renderMainContent()}</main>
      </div>

      <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WriteCraftShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
