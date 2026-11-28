import { notifyApiError } from '@/core/api/notify';
import { store } from '@/app/store';
import { showToast } from '@/app/store/uiSlice';

export const toastOk = (title: string, message = '') =>
  store.dispatch(showToast({ type: 'general', variant: 'success', title, message }));

export const copyText = async (text: string, label = 'Link disalin') => {
  try {
    await navigator.clipboard.writeText(text);
    toastOk(label, text);
  } catch (error) {
    notifyApiError(error, 'Gagal menyalin. Izinkan akses clipboard lalu coba lagi.');
  }
};

