import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../i18n/i18n-context';

/** «hace 5 minutos», refrescado cada 30 s. */
export function useRelativeTime(): (iso: string) => string {
  const { locale, t } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30_000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  const relative = useMemo(() => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }), [locale]);
  return (iso) => {
    const time = Date.parse(iso);
    if (Number.isNaN(time)) return '';
    const seconds = Math.round((time - Math.max(now, time)) / 1000);
    if (Math.abs(seconds) < 45) return t.workspace.justNow;
    const units: readonly [Intl.RelativeTimeFormatUnit, number][] = [
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60],
    ];
    for (const [unit, size] of units) {
      if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
    }
    return relative.format(seconds, 'second');
  };
}
