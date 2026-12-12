import React, { useState } from 'react';
import { useGameContext } from '../store/GameContext';

const DEFAULT_SCORE_WEIGHTS = [2, 2, 2, 2, 2, 2, 2, 1, 1];

const SCORE_CONDITIONS = [
  '指定点数以上', '指定点数以下', '指定点数±マージン以内',
  '指定プレイヤーより上', '指定プレイヤーより下',
  '本ターン平均点以上', '本ターン平均点以下',
  '自己最高得点以上', '自己最低得点以下'
];

// Shared difficulty controls for setup, active turns, and results.
const DifficultySettings = ({ duringTurn = false }) => {
  const { settings, setSettings } = useGameContext();
  const [minInput, setMinInput] = useState(String(settings.scoreTargetMin ?? 85));
  const [maxInput, setMaxInput] = useState(String(settings.scoreTargetMax ?? 95));
  const [rangeError, setRangeError] = useState('');
  const [themeWeightDrafts, setThemeWeightDrafts] = useState(() => (settings.themeCountWeights ?? [4, 3, 2]).map(String));
  const themeWeights = [0, 1, 2].map(i => settings.themeCountWeights?.[i] ?? [4, 3, 2][i]);
  const themeTotal = themeWeights.slice(0, settings.themeMax).reduce((a, b) => a + b, 0);
  const [marginInput, setMarginInput] = useState(String(settings.scoreMargin ?? 5));
  const weights = SCORE_CONDITIONS.map((_, i) => settings.scoreConditionWeights?.[i] ?? DEFAULT_SCORE_WEIGHTS[i]);
  const totalWeight = weights.reduce((sum, weight) => sum + (Number.isFinite(Number(weight)) && Number(weight) > 0 ? Number(weight) : 0), 0);
  const [weightDrafts, setWeightDrafts] = useState(() => SCORE_CONDITIONS.map((_, i) => String(settings.scoreConditionWeights?.[i] ?? DEFAULT_SCORE_WEIGHTS[i])));
  const update = (key, value) => setSettings(prev => ({ ...prev, [key]: value }));

  // Validate both endpoints together; allow temporary invalid ranges while editing.
  const changeRange = (minDraft, maxDraft) => {
    setMinInput(minDraft);
    setMaxInput(maxDraft);
    const min = minDraft.trim() === '' ? NaN : Number(minDraft);
    const max = maxDraft.trim() === '' ? NaN : Number(maxDraft);
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max > 100 || min > max) {
      setRangeError('0〜100の整数で下限≦上限にしてください。修正するまで直前の有効な範囲を使用します。');
      return;
    }
    setRangeError('');
    setSettings(prev => ({ ...prev, scoreTargetMin: min, scoreTargetMax: max }));
  };

  const commitThemeWeight = (index, draft) => {
    const value = draft.trim() === '' ? NaN : Number(draft);
    // Positive weights ensure all allowed counts remain possible for any maximum.
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      setThemeWeightDrafts(prev => prev.map((v, i) => i === index ? String(themeWeights[index]) : v));
      return;
    }
    setSettings(prev => {
      const next = [0, 1, 2].map(i => prev.themeCountWeights?.[i] ?? [4, 3, 2][i]);
      next[index] = value;
      return { ...prev, themeCountWeights: next };
    });
    setThemeWeightDrafts(prev => prev.map((v, i) => i === index ? String(value) : v));
  };

  const commitMargin = () => {
    const value = marginInput.trim() === '' ? NaN : Number(marginInput);
    if (Number.isInteger(value) && value >= 0 && value <= 100) {
      update('scoreMargin', value);
      setMarginInput(String(value));
    } else {
      setMarginInput(String(settings.scoreMargin ?? 5));
    }
  };

  const commitWeight = (index) => {
    const draft = weightDrafts[index];
    const value = draft.trim() === '' ? NaN : Number(draft);
    const next = [...weights];
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      setWeightDrafts(prev => prev.map((v, i) => i === index ? String(weights[index]) : v));
      return;
    }
    next[index] = value;
    // Always leave at least one enabled condition for both first and later turns.
    if (next.slice(0, 7).every(w => w === 0)) {
      setWeightDrafts(prev => prev.map((v, i) => i === index ? String(weights[index]) : v));
      return;
    }
    update('scoreConditionWeights', next);
    setWeightDrafts(prev => prev.map((v, i) => i === index ? String(value) : v));
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ marginBottom: '2rem', background: 'rgba(0,0,0,0.3)' }}>
      <h3 style={{ marginBottom: '1rem', color: 'var(--accent)' }}>GM用 難易度調整</h3>
      <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '1rem' }}>
        {duringTurn ? '変更は次のターン、または現在のターンで条件を再抽選したときに反映されます。' : '変更は次に生成されるターンの条件から反映されます。'}
      </p>
      <div className="grid-cols-2">
        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>最大テーマ数</label>
          <select value={settings.themeMax} onChange={e => update('themeMax', Number(e.target.value))}>
            <option value={1}>1個 (Easy)</option>
            <option value={2}>2個 (Normal)</option>
            <option value={3}>3個 (Hard)</option>
          </select>
        </div>
        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>順位点 対象者数</label>
          <select value={settings.rankTargets} onChange={e => update('rankTargets', Number(e.target.value))}>
            <option value={1}>1人</option><option value={2}>2人</option>
          </select>
        </div>
        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>差しウマ 発生組数</label>
          <select value={settings.sashiumaPairs} onChange={e => update('sashiumaPairs', Number(e.target.value))}>
            <option value={1}>1組</option><option value={2}>2組</option>
          </select>
        </div>
        <div>
          <label className="text-muted" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>点数条件 範囲</label>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <input aria-label="点数条件の下限" type="number" min="0" max="100" value={minInput}
              onChange={e => changeRange(e.target.value, maxInput)} style={{ padding: '0.5rem', minWidth: 0 }} />
            <span>〜</span>
            <input aria-label="点数条件の上限" type="number" min="0" max="100" value={maxInput}
              onChange={e => changeRange(minInput, e.target.value)} style={{ padding: '0.5rem', minWidth: 0 }} />
          </div>
          <div className="text-muted" style={{ fontSize: '0.75rem', marginTop: '0.4rem' }}>0〜100点、下限は上限以下にしてください。指定点数以上・以下・±の基準点に適用します。</div>
          {rangeError && <div role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: '0.4rem' }}>{rangeError}</div>}
          <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}>保存済み範囲：{settings.scoreTargetMin ?? 85}〜{settings.scoreTargetMax ?? 95}点</div>
        </div>
      </div>
      <div style={{ marginTop: '1.5rem' }}>
        <h4 style={{ color: 'var(--accent)', marginBottom: '0.5rem' }}>テーマ数の出現重み</h4>
        <p className="text-muted" style={{ fontSize: '0.85rem' }}>1〜100の整数。最大テーマ数を超える候補は抽選対象外です。初期重みは4・3・2です。</p>
        {[1, 2, 3].map((count, i) => (
          <div key={count} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', marginTop: '0.5rem' }}>
            <label htmlFor={`theme-weight-${count}`} style={{ flex: 1 }}>テーマ{count}個</label>
            <input id={`theme-weight-${count}`} type="number" min="1" max="100" step="1"
              value={themeWeightDrafts[i]}
              onChange={e => setThemeWeightDrafts(prev => prev.map((v, j) => j === i ? e.target.value : v))}
              onBlur={e => commitThemeWeight(i, e.target.value)}
              style={{ width: '75px', padding: '0.45rem' }} />
            <span className="text-muted" style={{ width: '65px', textAlign: 'right' }}>{count <= settings.themeMax && themeTotal > 0 ? `${(themeWeights[i] / themeTotal * 100).toFixed(1)}%` : '対象外'}</span>
          </div>
        ))}
        <button className="btn btn-secondary" style={{ marginTop: '0.75rem' }} onClick={() => {
          update('themeCountWeights', [4, 3, 2]);
          setThemeWeightDrafts(['4', '3', '2']);
        }}>テーマ重みを初期値に戻す</button>
      </div>
      <div style={{ marginTop: '1.5rem' }}>
        <label className="text-muted" htmlFor="score-margin" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>±条件のマージン値（点）</label>
        <input id="score-margin" type="number" min="0" max="100" step="1" value={marginInput}
          onChange={e => setMarginInput(e.target.value)} onBlur={commitMargin}
          style={{ padding: '0.5rem', maxWidth: '160px' }} />
        <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: '0.4rem' }}>
          例：初期値5なら「90点±5点」（85.000〜95.000点）。整数のみ設定できます。
        </div>
      </div>
      <div style={{ marginTop: '1.5rem' }}>
        <h4 style={{ marginBottom: '0.5rem', color: 'var(--accent)' }}>点数条件の出現重み</h4>
        <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
          0は出現なし、1〜100で設定。各条件の出現確率は「重み ÷ 有効な条件の重み合計」です。初期重みは最初の7条件が2、残り2条件が1。
          表示確率は2ターン目以降の目安です。初回ターンは自己最高・自己最低条件を除いて再計算されます。最初の7条件はすべて0にできません。
        </p>
        <div style={{ display: 'grid', gap: '0.65rem' }}>
          {SCORE_CONDITIONS.map((label, i) => (
            <div key={i} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
              <label htmlFor={`condition-weight-${i}`} style={{ fontSize: '0.9rem', flex: 1 }}>
                {label}{i >= 7 && <span className="text-muted">（2ターン目以降）</span>}
              </label>
              <input id={`condition-weight-${i}`} aria-label={`${label}の重み`} type="number" min="0" max="100" step="1"
                value={weightDrafts[i]} onChange={e => setWeightDrafts(prev => prev.map((v, j) => j === i ? e.target.value : v))}
                onBlur={() => commitWeight(i)}
                style={{ width: '75px', padding: '0.45rem', flexShrink: 0 }} />
              <span className="text-muted" style={{ width: '54px', fontSize: '0.8rem', textAlign: 'right' }}>
                {totalWeight > 0 ? `${((Number(weights[i]) || 0) / totalWeight * 100).toFixed(1)}%` : '0%'}
              </span>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '0.9rem' }}>
          <button className="btn btn-secondary" style={{ padding: '0.5rem 0.8rem' }}
            onClick={() => {
              update('scoreConditionWeights', [...DEFAULT_SCORE_WEIGHTS]);
              setWeightDrafts(DEFAULT_SCORE_WEIGHTS.map(String));
            }}>重みを初期値に戻す</button>
          <button className="btn btn-secondary" style={{ padding: '0.5rem 0.8rem' }}
            onClick={() => {
              update('scoreConditionWeights', SCORE_CONDITIONS.map(() => 1));
              setWeightDrafts(SCORE_CONDITIONS.map(() => '1'));
            }}>重みを均等に戻す</button>
        </div>
      </div>
    </div>
  );
};

export default DifficultySettings;
