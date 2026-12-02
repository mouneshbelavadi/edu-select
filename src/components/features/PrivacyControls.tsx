'use client';
import { useState } from 'react';
export function PrivacyControls() {
  const [message, setMessage] = useState('');
  return <div className="space-y-3"><p>This removes this browser’s offline shortlist, saved careers, comparisons, student profiles and preferences. It does not delete your server account or sign you out.</p><button className="min-h-12 rounded-lg border border-slate-500 px-5" onClick={() => {
    try {
      for (const key of ['eduselect-offline-shortlist', 'saved_careers', 'eduselect_compare_colleges', 'eduselect_medical_compare', 'student_profile', 'eduselect_student_profile', 'onboarding_dismissed', 'eduselect-language']) localStorage.removeItem(key);
      setMessage('Local data cleared. Reload the page to reset active preferences.');
    } catch { setMessage('Storage is unavailable. Clear this site’s data in your browser settings.'); }
  }}>Clear my local data</button><p role="status">{message}</p></div>;
}
