// Unit test settings.ts — stub storage ala Map (lihat AGENTS.md: prioritas
// test logic murni; komponen diuji manual di browser).

import { describe, expect, it } from 'vitest';
import {
	DEFAULT_SETTINGS,
	SETTINGS_KEY,
	loadSettings,
	saveSettings,
} from './settings';

function makeStorage(initial: Record<string, string> = {}) {
	const map = new Map(Object.entries(initial));
	return {
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => void map.set(key, value),
		_dump: () => Object.fromEntries(map),
	};
}

describe('loadSettings', () => {
	it('storage kosong → default', () => {
		expect(loadSettings(makeStorage())).toEqual(DEFAULT_SETTINGS);
	});

	it('JSON korup / bukan JSON → default, tanpa throw', () => {
		expect(loadSettings(makeStorage({ [SETTINGS_KEY]: '{oops' }))).toEqual(
			DEFAULT_SETTINGS,
		);
	});

	it('round-trip: hasil saveSettings terbaca kembali utuh', () => {
		const storage = makeStorage();
		const next = {
			overlayByMode: { photo: 'cat', video: 'blur' },
			photoFrameId: 'film',
			captureMode: 'triple',
			mediaMode: 'video',
		} as const;
		saveSettings(storage, next);
		expect(loadSettings(storage)).toEqual(next);
	});

	it('tema foto yang tidak valid utk mode video → fallback blur', () => {
		const storage = makeStorage({
			[SETTINGS_KEY]: JSON.stringify({ overlayByMode: { video: 'cat' } }),
		});
		expect(loadSettings(storage).overlayByMode.video).toBe('blur');
	});

	it('tema tak dikenal / id bingkai tak dikenal / mode salah → fallback', () => {
		const storage = makeStorage({
			[SETTINGS_KEY]: JSON.stringify({
				overlayByMode: { photo: 'hantu', video: 42 },
				photoFrameId: 'golden',
				captureMode: 'sepuluh',
				mediaMode: 'audio',
			}),
		});
		expect(loadSettings(storage)).toEqual(DEFAULT_SETTINGS);
	});
});

describe('saveSettings', () => {
	it('setItem gagal (private mode) → tidak throw', () => {
		const throwing = {
			getItem: () => null,
			setItem: () => {
				throw new DOMException('quota');
			},
		};
		expect(() => saveSettings(throwing, DEFAULT_SETTINGS)).not.toThrow();
	});
});
