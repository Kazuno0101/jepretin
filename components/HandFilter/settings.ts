// Persistensi preferensi UI (localStorage) — dipisah dari komponen supaya
// validasi terhadap data localStorage (input tidak dipercaya) bisa
// di-unit-test tanpa DOM. Yang dipersist HANYA preferensi kontrol; foto/
// video hasil tetap hanya di memori (privasi — tidak ada data keluar).

import { OVERLAYS } from './overlays';
import { DEFAULT_PHOTO_FRAME_ID, PHOTO_FRAMES } from './photoFrames';
import type { CaptureMode, MediaMode } from './types';

export const SETTINGS_KEY = 'jepretin-settings-v1';

export interface PersistedSettings {
	/** Tema aktif per mode hasil (foto & video punya list tema berbeda). */
	overlayByMode: Record<MediaMode, string>;
	photoFrameId: string;
	captureMode: CaptureMode;
	mediaMode: MediaMode;
}

export const DEFAULT_SETTINGS: PersistedSettings = {
	overlayByMode: { photo: 'frame', video: 'blur' },
	photoFrameId: DEFAULT_PHOTO_FRAME_ID,
	captureMode: 'single',
	mediaMode: 'photo',
};

const MEDIA_MODES: ReadonlyArray<MediaMode> = ['photo', 'video'];
const CAPTURE_MODES: ReadonlyArray<CaptureMode> = ['single', 'triple'];

/** Tema valid untuk mode itu (harus terdaftar & `modes`-nya mengizinkan). */
function overlayIdFor(id: unknown, mode: MediaMode, fallback: string): string {
	if (typeof id !== 'string') return fallback;
	return OVERLAYS.some((o) => o.id === id && (o.modes?.includes(mode) ?? true)) ?
			id
		:	fallback;
}

function pick<T extends string>(value: unknown, allowed: ReadonlyArray<T>, fallback: T): T {
	return typeof value === 'string' && (allowed as readonly string[]).includes(value) ?
			(value as T)
		:	fallback;
}

/**
 * Baca & validasi settings dari storage. JSON korup, key hilang, atau id
 * yang tidak terdaftar → fallback ke default (bukan throw).
 */
export function loadSettings(
	storage: Pick<Storage, 'getItem'>,
): PersistedSettings {
	try {
		const raw = storage.getItem(SETTINGS_KEY);
		if (!raw) return { ...DEFAULT_SETTINGS };
		const parsed = JSON.parse(raw) as Partial<PersistedSettings>;
		const overlayByMode = (parsed.overlayByMode ?? {}) as Record<string, unknown>;
		return {
			overlayByMode: {
				photo: overlayIdFor(overlayByMode.photo, 'photo', DEFAULT_SETTINGS.overlayByMode.photo),
				video: overlayIdFor(overlayByMode.video, 'video', DEFAULT_SETTINGS.overlayByMode.video),
			},
			photoFrameId:
				typeof parsed.photoFrameId === 'string' &&
				PHOTO_FRAMES.some((f) => f.id === parsed.photoFrameId) ?
					parsed.photoFrameId
				:	DEFAULT_SETTINGS.photoFrameId,
			captureMode: pick(parsed.captureMode, CAPTURE_MODES, 'single'),
			mediaMode: pick(parsed.mediaMode, MEDIA_MODES, 'photo'),
		};
	} catch {
		return { ...DEFAULT_SETTINGS };
	}
}

/** Simpan settings; kegagalan (mode privat/kua penuh) diabaikan diam-diam. */
export function saveSettings(
	storage: Pick<Storage, 'setItem'>,
	settings: PersistedSettings,
): void {
	try {
		storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
	} catch {
		// Biarkan — preferensi gagal disimpan bukan error yang mengganggu UX.
	}
}
