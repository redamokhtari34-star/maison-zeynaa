import React, { useState } from 'react';
import { 
  Settings, 
  Trash2, 
  FileJson, 
  Upload, 
  Download, 
  MapPin, 
  Phone, 
  Store, 
  CheckCircle, 
  AlertTriangle,
  Info
} from 'lucide-react';
import { Language } from '../types';
import { translations } from '../translations';
import {
  resetDatabaseToDefaults,
  addHistoryEntry, 
  getFullDatabaseState, 
  saveDresses, 
  saveBijoux, 
  saveClientes, 
  saveReservations, 
  saveTransactions,
  optimizeStoredPhotos
} from '../lib/storage';
import { notifyError, notifySuccess } from '../lib/toast';
import { askConfirm } from '../lib/confirm';

interface ParametresProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onResetData: () => void;
  languageList: Language[];
}

export default function Parametres({ language, onLanguageChange, onResetData }: ParametresProps) {
  const t = translations[language];
  const isRtl = language === 'ar';
  const [photoProgress, setPhotoProgress] = useState<{ done: number; total: number } | null>(null);

  const handleOptimizePhotos = async () => {
    const ok = await askConfirm({
      title: language === 'fr' ? 'Alléger les photos' : 'تخفيف الصور',
      message: language === 'fr'
        ? 'Les photos des robes et bijoux déjà en ligne seront réduites (environ 6 fois plus légères). Les photos restent les mêmes à l’écran. Gardez cette page ouverte jusqu’à la fin.'
        : 'سيتم تصغير حجم صور الفساتين والمجوهرات. أبقي هذه الصفحة مفتوحة حتى النهاية.',
      confirmLabel: language === 'fr' ? 'Alléger' : 'تخفيف',
      cancelLabel: language === 'fr' ? 'Annuler' : 'إلغاء'
    });
    if (!ok) return;
    setPhotoProgress({ done: 0, total: 0 });
    try {
      const r = await optimizeStoredPhotos((done, total) => setPhotoProgress({ done, total }));
      const mb = (r.savedBytes / 1_000_000).toFixed(0);
      if (r.failed > 0) {
        notifyError(language === 'fr'
          ? `${r.optimized} photos allégées (${mb} Mo gagnés), ${r.failed} en échec — relancez plus tard.`
          : `${r.optimized} صور، ${r.failed} فشلت`);
      } else {
        notifySuccess(language === 'fr'
          ? `${r.optimized} photos allégées — ${mb} Mo gagnés.`
          : `تم تخفيف ${r.optimized} صورة`);
      }
    } catch (e: any) {
      notifyError(language === 'fr'
        ? `Impossible d’accéder aux photos : ${e?.message || e}`
        : 'تعذر الوصول إلى الصور');
    } finally {
      setPhotoProgress(null);
    }
  };

  const [salonName, setSalonName] = useState('Maison Zeyna');
  const [phone, setPhone] = useState('0550 12 34 56');
  const [address, setAddress] = useState('Hydra, Alger, Algérie');
  const [openingHours, setOpeningHours] = useState('09:00 - 19:00');

  // Trigger JSON backup download
  const handleBackupDownload = () => {
    const data = getFullDatabaseState();

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `maison_zeyna_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    addHistoryEntry(
      language === 'fr' ? 'Sauvegarde téléchargée' : 'تحميل نسخة احتياطية',
      "Une copie de sauvegarde de toutes les données du magasin a été exportée au format JSON."
    );
  };

  // Trigger JSON backup restore upload
  const handleBackupRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = async (uploadEvent) => {
        try {
          const parsed = JSON.parse(uploadEvent.target?.result as string);
          
          const msg = language === 'fr'
            ? 'Êtes-vous sûr d’importer ce fichier de sauvegarde ? Les données actuelles seront synchronisées avec Supabase.'
            : 'هل أنت متأكد من استيراد ملف النسخة الاحتياطية هذا؟ سيتم استبدال البيانات الحالية بالكامل.';
          
          if (await askConfirm({ title: language === 'fr' ? 'Restaurer une sauvegarde' : 'استعادة نسخة', message: msg, confirmLabel: language === 'fr' ? 'Restaurer' : 'استعادة', cancelLabel: language === 'fr' ? 'Annuler' : 'إلغاء' })) {
            if (parsed.dresses) saveDresses(parsed.dresses);
            if (parsed.bijoux) saveBijoux(parsed.bijoux);
            if (parsed.clientes) saveClientes(parsed.clientes);
            if (parsed.reservations) saveReservations(parsed.reservations);
            if (parsed.transactions) saveTransactions(parsed.transactions);

            notifySuccess(language === 'fr' ? 'Restauration réussie — envoi vers le cloud…' : 'تم استيراد البيانات بنجاح !');
            // Reloading at once aborted the background Supabase writes, and the
            // reload then pulled the old cloud data back over the restore.
            window.setTimeout(() => window.location.reload(), 5000);
          }
        } catch (err) {
          notifyError(language === 'fr' ? 'Format de fichier de sauvegarde non valide !' : 'صيغة ملف غير صحيحة !');
        }
      };
    }
  };

  // App.tsx owns the confirmation for this one, so it is not asked twice.
  const handleFactoryReset = () => onResetData();

  return (
    <div className={`space-y-8 ${isRtl ? 'text-right' : 'text-left'}`} dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${
        isRtl ? 'sm:flex-row-reverse' : ''
      }`}>
        <div>
          <h2 className="font-display text-[2rem] leading-tight text-neutral-900">
            {language === 'fr' ? 'Paramètres Généraux du Salon' : 'إعدادات الصالون والمحل'}
          </h2>
          <p className="mt-1 text-[15px] text-neutral-500">
            {language === 'fr' 
              ? `Personnalisez le fonctionnement de votre boutique, sauvegardez ou réinitialisez vos données.`
              : `قومي بتخصيص صالونك، إدارة لغة الواجهة، وتحميل أو استيراد النسخ الاحتياطية للسلامة.`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left: General Info Settings Form */}
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 space-y-6">
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Store size={18} className="text-violet-600" />
            <span>{language === 'fr' ? 'Coordonnées de la boutique' : 'معلومات وتفاصيل المحل'}</span>
          </h3>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 block">{language === 'fr' ? 'Nom du magasin' : 'اسم المحل'}</label>
              <input
                id="settings-salon-name"
                type="text"
                value={salonName}
                onChange={(e) => setSalonName(e.target.value)}
                className={`w-full p-3 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-violet-500 font-bold ${
                  isRtl ? 'text-right' : 'text-left'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 block">{language === 'fr' ? 'Numéro de téléphone' : 'رقم الهاتف'}</label>
              <input
                id="settings-salon-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-3 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-violet-500 text-left font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 block">{language === 'fr' ? 'Adresse physique' : 'العنوان الجغرافي'}</label>
              <input
                id="settings-salon-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={`w-full p-3 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-violet-500 ${
                  isRtl ? 'text-right' : 'text-left'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700 block">{language === 'fr' ? 'Heures d’ouverture' : 'ساعات العمل'}</label>
              <input
                id="settings-salon-hours"
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                className="w-full p-3 border border-neutral-200 rounded-xl text-sm focus:outline-none focus:border-violet-500 font-mono"
              />
            </div>
          </div>

          <div className="p-3.5 bg-violet-50/50 border border-violet-100 rounded-2xl flex gap-2.5 items-start text-xs text-violet-900">
            <Info size={16} className="text-violet-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {language === 'fr' 
                ? 'Ces informations apparaîtront automatiquement sur l’en-tête de vos reçus et factures imprimables.' 
                : 'هذه المعلومات تظهر تلقائياً في ترويسة جميع السندات والفواتير المطبوعة المسلمة للزبونات.'}
            </p>
          </div>
        </div>

        {/* Right: Backup controls */}
        <div className="space-y-8">

          <div className="bg-white p-6 rounded-2xl border border-neutral-200 space-y-4">
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Download size={18} className="text-violet-600" />
              <span>{language === 'fr' ? 'Alléger les photos' : 'تخفيف الصور'}</span>
            </h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              {language === 'fr'
                ? 'Réduit le poids des photos déjà en ligne pour rester dans la limite gratuite de Supabase. Les nouvelles photos sont déjà allégées automatiquement.'
                : 'يقلل حجم الصور الموجودة. الصور الجديدة تُخفف تلقائياً.'}
            </p>
            <button
              type="button"
              onClick={handleOptimizePhotos}
              disabled={photoProgress !== null}
              className="w-full p-3 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {photoProgress
                ? (language === 'fr'
                    ? `Allègement… ${photoProgress.done}/${photoProgress.total || '?'}`
                    : `جارٍ… ${photoProgress.done}/${photoProgress.total || '?'}`)
                : (language === 'fr' ? 'Alléger les photos existantes' : 'تخفيف الصور الحالية')}
            </button>
          </div>

          {/* Backup Database management */}
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 space-y-5">
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <FileJson size={18} className="text-violet-600" />
              <span>{language === 'fr' ? 'Sauvegarde & Sécurité' : 'حفظ واستيراد البيانات'}</span>
            </h3>

            <p className="text-xs text-gray-400 leading-relaxed">
              {language === 'fr' 
                ? 'Exportez toutes vos fiches clientes, réservations, caisse et catalogue sous forme de fichier de sauvegarde, ou importez un ancien fichier.' 
                : 'قومي بتنزيل نسخة كاملة من سجلات صالونك كملف خارجي للسلامة، أو استعيدي نسخة سابقة بأمان.'}
            </p>

            <div className="grid grid-cols-2 gap-3">
              {/* Download JSON backup */}
              <button
                id="download-backup-btn"
                type="button"
                onClick={handleBackupDownload}
                className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 text-gray-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Download size={14} />
                <span>{language === 'fr' ? 'Télécharger' : 'تحميل نسخة'}</span>
              </button>

              {/* Upload backup JSON */}
              <label className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 text-gray-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all text-center">
                <Upload size={14} />
                <span>{language === 'fr' ? 'Restaurer' : 'استيراد نسخة'}</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleBackupRestore}
                  className="hidden"
                />
              </label>
            </div>

            {/* Reset — spells out exactly what goes and what stays */}
            <div className="pt-4 border-t border-dashed border-neutral-200">
              <span className="eyebrow !text-red-600">{language === 'fr' ? 'Zone de danger' : 'منطقة الخطر'}</span>

              <p className="mt-2 text-[13px] leading-relaxed text-neutral-600">
                {language === 'fr'
                  ? 'Efface définitivement les clientes, les réservations, la caisse et le journal d’activité, sur cet appareil comme dans le cloud.'
                  : 'يحذف نهائياً الزبونات والحجوزات والصندوق وسجل النشاط، على هذا الجهاز وفي السحابة.'}
              </p>

              <p className={`mt-2 flex items-center gap-1.5 text-[13px] font-medium text-green-700 ${isRtl ? 'flex-row-reverse' : ''}`}>
                <CheckCircle size={13} />
                {language === 'fr'
                  ? 'Les catalogues de robes et de bijoux sont conservés.'
                  : 'يتم الاحتفاظ بكتالوج الفساتين والمجوهرات.'}
              </p>

              <button
                id="factory-reset-btn"
                type="button"
                onClick={handleFactoryReset}
                className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 ${
                  isRtl ? 'flex-row-reverse' : ''
                }`}
              >
                <Trash2 size={15} />
                <span>
                  {language === 'fr'
                    ? 'Réinitialiser (sauf robes et bijoux)'
                    : 'إعادة الضبط (باستثناء الفساتين والمجوهرات)'}
                </span>
              </button>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
