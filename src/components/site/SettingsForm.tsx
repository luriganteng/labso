"use client";

import { useApp, type HintFrequency, type ThemePref } from "@/components/AppProvider";
import { playSound } from "@/lib/sound";

const FREQ: [HintFrequency, string, string][] = [
  ["sering", "Sering", "Kernel menjelaskan banyak hal, termasuk celoteh tambahan."],
  ["secukupnya", "Secukupnya", "Arahan awal dan reaksi atas jawaban. Disarankan."],
  ["diminta", "Hanya kalau diminta", "Kernel hanya memberi arahan saat Anda menekan tombol petunjuk atau menjawab."],
];
const THEMES: [ThemePref, string][] = [["system", "Ikuti perangkat"], ["light", "Terang"], ["dark", "Gelap"]];

export function SettingsForm() {
  const { settings, update, loggedIn } = useApp();
  return (
    <div className="stack">
      <fieldset className="fieldset">
        <legend>Seberapa sering Kernel muncul</legend>
        <div className="choice-list">
          {FREQ.map(([v, l, d]) => (
            <label key={v} className={`choice${settings.hintFrequency === v ? " on" : ""}`}>
              <input type="radio" name="freq" checked={settings.hintFrequency === v} onChange={() => update({ hintFrequency: v })} />
              <span><b>{l}</b><br /><span className="muted sm">{d}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>Tampilan</legend>
        <div className="radios">
          {THEMES.map(([v, l]) => (
            <label key={v}><input type="radio" name="theme" checked={settings.theme === v} onChange={() => update({ theme: v })} /> {l}</label>
          ))}
        </div>
      </fieldset>
      <fieldset className="fieldset">
        <legend>Suara</legend>
        <label className="radios" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" checked={settings.soundOn} onChange={(e) => { update({ soundOn: e.target.checked }); if (e.target.checked) playSound("ok"); }} />
          Efek suara saat menjawab
        </label>
      </fieldset>
      {!loggedIn && <p className="muted sm">Pengaturan tamu disimpan di browser ini saja.</p>}
    </div>
  );
}
