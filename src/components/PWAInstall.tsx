import React, { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { Button, Dialog } from './ui/primitives.tsx';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <Button
        variant="secondary"
        size={compact ? 'sm' : 'default'}
        onClick={() => void install()}
        className={compact ? 'w-full justify-start' : ''}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install app</span>
      </Button>
    );
  }

  if (isIOS) {
    return (
      <>
        <Button
          variant="secondary"
          size={compact ? 'sm' : 'default'}
          onClick={() => setShowIOSGuide(true)}
          className={compact ? 'w-full justify-start' : ''}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install on iOS</span>
        </Button>
        <Dialog
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Add to Home Screen"
          description="Install Women's Health Companion on iPhone or iPad for quick access."
        >
          <ol className="space-y-3 text-sm text-[#5E4952] list-decimal pl-5 leading-relaxed">
            <li>Tap the Share button in the Safari toolbar.</li>
            <li>Scroll down and choose Add to Home Screen.</li>
            <li>Tap Add to launch the companion like an app.</li>
          </ol>
          <div className="mt-6 flex justify-end">
            <Button variant="primary" onClick={() => setShowIOSGuide(false)}>
              Done
            </Button>
          </div>
        </Dialog>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-2xl bg-[#35252B] px-4 py-2.5 text-xs font-medium text-[#FFF9F6] shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0 text-[#FCE4EB]" />
      <span>Offline mode — reconnect to sync new entries</span>
    </div>
  );
};
