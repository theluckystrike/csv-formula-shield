import { PluginSettingTab, type SettingDefinitionItem, type Setting } from 'obsidian';
import { sponsorsSettingItems, proNoticeKind, renderProValueCard } from './license/github-obsidian';
import { PRO_UI } from './pro';
import type CsvFormulaShieldPlugin from './main';
import type { Policy } from './csv';
import { helloSettingItems } from './hello/settings';

export interface ShieldSettings extends Policy { policies: Record<string, Policy> }
export const DEFAULT_SETTINGS: ShieldSettings = { retainNegativeNumbers: false, policies: {} };

export function normalizeSettings(saved: unknown): ShieldSettings {
	const s = saved && typeof saved === 'object' ? saved as Record<string, unknown> : {};
	const policies: Record<string, Policy> = Object.create(null) as Record<string, Policy>;
	if (s.policies && typeof s.policies === 'object') {
		let count = 0;
		for (const [rawPath, policy] of Object.entries(s.policies as Record<string, unknown>)) {
			if (count >= 200) break;
			const path = rawPath.replace(/\\/g, '/').trim();
			if (!path || path === '__proto__' || path === 'constructor' || path === 'prototype') continue;
			if (policy && typeof policy === 'object' && 'retainNegativeNumbers' in policy && typeof policy.retainNegativeNumbers === 'boolean') {
				if (!(path in policies)) count++;
				policies[path] = { retainNegativeNumbers: policy.retainNegativeNumbers };
			}
		}
	}
	return { retainNegativeNumbers: s.retainNegativeNumbers === true, policies };
}

export class ShieldSettingTab extends PluginSettingTab {
	constructor(private owner: CsvFormulaShieldPlugin) { super(owner.app, owner); }

	getSettingDefinitions(): SettingDefinitionItem[] {
		// The product rows, then the "More from NoteMods" card (packages/hello).
		return [...this.productSettingDefinitions(), ...helloSettingItems()];
	}

	productSettingDefinitions(): SettingDefinitionItem[] {
		return [
			{ name: 'Retain strict negative numbers', desc: 'Default for a new preview. Off escapes -12. On retains decimal numbers such as -12, -0.5 and -2e3.', control: { type: 'toggle', key: 'retainNegativeNumbers', defaultValue: false } },
			{ name: 'Pro catalog value', visible: () => !this.owner.pro || proNoticeKind(this.owner.pro) === 'pitch', render: (setting: Setting) => { setting.settingEl.empty(); renderProValueCard(setting.settingEl, { pluginId: 'csv-formula-shield', surface: 'settings', detail: PRO_UI.proSummary, proFeatures: ['Save up to 200 per-file export policies so each CSV remembers its negative number setting', 'Audit up to 20 vault CSV files together with affected cell counts and parse error summaries', 'Export a combined JSON audit report with original and escaped cell findings up to 20 MiB'] }); } }, ...(this.owner.pro ? sponsorsSettingItems(this.owner.pro, PRO_UI) : []),
		];
	}
}
