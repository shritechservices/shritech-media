import React, { useEffect, useRef, useState } from 'react';
import { Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Btn, Card, Cols, Field, Hero, Pill, Press, Rise, Screen, T, useConfirm, useToast, useWide } from '../ui';
import { useTheme } from '../theme';
import { api } from '../api';
import { getMe } from '../data';
import type { Flow, FlowBtn, FlowGate, FlowStep } from '../types';

const newId = () => 's' + Math.random().toString(36).slice(2, 8);
const BTN_TYPES: { v: FlowBtn['type']; label: string; icon: any }[] = [
  { v: 'step', label: 'Next message', icon: 'arrow-forward-circle-outline' },
  { v: 'url', label: 'Link / PDF', icon: 'link-outline' },
  { v: 'whatsapp', label: 'WhatsApp', icon: 'logo-whatsapp' },
  { v: 'call', label: 'Call', icon: 'call-outline' },
];
const GATE_TYPES: { v: FlowBtn['type']; label: string; icon: any }[] = [
  { v: 'recheck', label: "I've followed ✅", icon: 'checkmark-circle-outline' },
  { v: 'url', label: 'Link / profile', icon: 'link-outline' },
  { v: 'whatsapp', label: 'WhatsApp', icon: 'logo-whatsapp' },
  { v: 'call', label: 'Call', icon: 'call-outline' },
];
const defaultGate = (ig: string): FlowGate => ({
  text: `🙏 Please follow ${ig ? '@' + ig : 'us'} to unlock our offers!\n\nAfter following, tap “I've followed” below 👇`,
  buttons: [{ title: "✅ I've followed", type: 'recheck' }, { title: '👤 Open profile', type: 'url', url: ig ? `https://instagram.com/${ig}` : '' }],
});
const MAX_BTN = 20;
const len = (s: string) => [...s].length;

/** Ready-made example the owner can edit (plans → posts per month → call / WhatsApp). */
function exampleSteps(phone: string): FlowStep[] {
  const p = phone.replace(/\D/g, '').slice(-10);
  const contact = (): FlowBtn[] => [{ title: '📞 Call us', type: 'call', phone: p }, { title: '💬 WhatsApp us', type: 'whatsapp', phone: p, wa_text: 'Hi, I want to know more about your plans' }];
  const ids = ['s1', 's2', 's3', 's4', 's5', 's6', 's7'];
  return [
    { id: ids[0], text: 'Hello 👋 Thanks for your message!\nWhich plan would you like to see?', buttons: [{ title: 'Monthly', type: 'step', step: ids[1] }, { title: 'Yearly', type: 'step', step: ids[2] }, { title: 'Subscription', type: 'step', step: ids[3] }] },
    { id: ids[1], text: '📅 Monthly plan\n• Posts on Facebook & Instagram\n• Reels + images\n\nPrice: ₹____ per month (edit this)', buttons: contact() },
    { id: ids[2], text: '🗓️ Yearly plan\n• 12 months of posting\n• Best value\n\nPrice: ₹____ per year (edit this)', buttons: contact() },
    { id: ids[3], text: 'How many posts do you need every month? 👇', buttons: [{ title: '50 posts / month', type: 'step', step: ids[4] }, { title: '10 posts / month', type: 'step', step: ids[5] }, { title: '5 posts / month', type: 'step', step: ids[6] }] },
    { id: ids[4], text: '🚀 50 posts per month\nPrice: ₹____ (edit this)\n\nTalk to us to start today 👇', buttons: contact() },
    { id: ids[5], text: '⭐ 10 posts per month\nPrice: ₹____ (edit this)\n\nTalk to us to start today 👇', buttons: contact() },
    { id: ids[6], text: '✅ 5 posts per month\nPrice: ₹____ (edit this)\n\nTalk to us to start today 👇', buttons: contact() },
  ];
}

function Chip({ on, label, icon, onPress, color }: { on: boolean; label: string; icon?: any; onPress: () => void; color?: string }) {
  const { t } = useTheme(); const c = color ?? t.green;
  return (
    <Press onPress={onPress} haptic={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 99, backgroundColor: on ? c : t.card2, borderWidth: 1, borderColor: on ? c : t.line }}>
      {icon ? <Ionicons name={icon} size={14} color={on ? t.onGreen : t.mut} /> : null}
      <T w="s" size={12} c={on ? t.onGreen : t.text}>{label}</T>
    </Press>
  );
}

function ButtonEditor({ b, i, steps, selfIndex, onChange, onRemove, onNewStep, types = BTN_TYPES }: { b: FlowBtn; i: number; steps: FlowStep[]; selfIndex: number; onChange: (b: FlowBtn) => void; onRemove: () => void; onNewStep: () => void; types?: typeof BTN_TYPES }) {
  const { t } = useTheme(); const over = len(b.title) > MAX_BTN;
  return (
    <View style={{ backgroundColor: t.card2, borderRadius: 16, padding: 12, gap: 10, borderWidth: 1, borderColor: t.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: t.goldSoft, alignItems: 'center', justifyContent: 'center' }}><T w="b" size={12} c={t.gold}>{i + 1}</T></View>
        <T w="s" size={13} style={{ flex: 1 }}>Button {i + 1}</T>
        <Press onPress={onRemove} haptic={false}><Ionicons name="close-circle" size={22} color={t.mut} /></Press>
      </View>
      <Field value={b.title} onChange={(v) => onChange({ ...b, title: v })} placeholder="Button name, e.g. Monthly" />
      <T size={11} c={over ? t.red : t.mut} style={{ marginTop: -6, textAlign: 'right' }}>{len(b.title)}/{MAX_BTN}{over ? ' · too long' : ''}</T>
      <T s="mut" size={12}>When tapped</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {types.map((x) => <Chip key={x.v} on={b.type === x.v} label={x.label} icon={x.icon} onPress={() => onChange({ title: b.title, type: x.v, phone: b.phone, url: b.url, step: b.step, wa_text: b.wa_text })} />)}
      </View>
      {b.type === 'recheck' ? (
        <T s="mut" size={12}>Checks again — if they now follow you, the flow starts. If not, this message is sent again.</T>
      ) : b.type === 'step' ? (
        <View style={{ gap: 6 }}>
          <T s="mut" size={12}>Send this message next</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {steps.map((s, k) => k === selfIndex ? null : <Chip key={s.id} on={b.step === s.id} color={t.gold} label={`${k + 1}. ${(s.text.split('\n')[0] || 'Message').slice(0, 16)}`} onPress={() => onChange({ ...b, step: s.id })} />)}
            <Chip on={false} icon="add" label="New message" onPress={onNewStep} />
          </View>
          {!b.step || !steps.some((s) => s.id === b.step) ? <T size={11} c={t.red}>Choose a message above</T> : null}
        </View>
      ) : b.type === 'url' ? (
        <Field value={b.url ?? ''} onChange={(v) => onChange({ ...b, url: v })} placeholder="https://… (website or PDF link)" keyboard="url" />
      ) : (
        <View style={{ gap: 8 }}>
          <Field value={b.phone ?? ''} onChange={(v) => onChange({ ...b, phone: v })} placeholder="Mobile number, e.g. 9993615146" keyboard="phone-pad" />
          {b.type === 'whatsapp' ? <Field value={b.wa_text ?? ''} onChange={(v) => onChange({ ...b, wa_text: v })} placeholder="Ready message (optional), e.g. Hi, I want the yearly plan" /> : null}
        </View>
      )}
    </View>
  );
}

/** Phone-style preview — tap the buttons to walk through the flow. */
function ChatPreview({ steps, trigger, platform, gate }: { steps: FlowStep[]; trigger: string; platform: string; gate?: FlowGate | null }) {
  const { t } = useTheme(); const toast = useToast();
  const [hist, setHist] = useState<{ me?: string; step?: string }[]>([]);
  const [asFollower, setAsFollower] = useState(false);
  const first = steps[0]?.id;
  const begin = () => (first ? [{ me: trigger }, { step: gate && !asFollower ? '__gate' : first }] : []);
  useEffect(() => { setHist(begin()); }, [first, trigger, !!gate, asFollower]);
  const all: FlowStep[] = gate ? [...steps, { id: '__gate', text: gate.text, buttons: gate.buttons }] : steps;
  const tapBtn = (b: FlowBtn) => {
    if (b.type === 'recheck') { if (first) setHist((h) => [...h, { me: b.title }, { step: first }]); return; }
    if (b.type === 'step') { if (steps.some((s) => s.id === b.step)) setHist((h) => [...h, { me: b.title }, { step: b.step }]); else toast('Choose which message this button sends', false); return; }
    const link = b.type === 'url' ? b.url : b.type === 'whatsapp' ? `https://wa.me/91${(b.phone ?? '').replace(/\D/g, '').slice(-10)}` : `tel:+91${(b.phone ?? '').replace(/\D/g, '').slice(-10)}`;
    toast(b.type === 'call' ? `Opens the phone dialer: ${b.phone}` : `Opens: ${link}`);
  };
  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1, borderColor: t.line }}>
        <Ionicons name={platform === 'facebook' ? 'logo-facebook' : 'logo-instagram'} size={20} color={platform === 'facebook' ? '#1877F2' : '#E1306C'} />
        <T w="b" size={14} style={{ flex: 1 }}>Try your flow</T>
        <Press onPress={() => setHist(begin())} haptic={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Ionicons name="refresh" size={16} color={t.green} /><T w="s" size={12} c={t.green}>Restart</T></Press>
      </View>
      {gate ? (
        <View style={{ flexDirection: 'row', gap: 6, padding: 10, paddingBottom: 0, flexWrap: 'wrap', alignItems: 'center' }}>
          <T s="mut" size={12}>Preview as:</T>
          <Chip on={!asFollower} label="Not following" icon="person-add-outline" onPress={() => setAsFollower(false)} />
          <Chip on={asFollower} label="Follower" icon="people-outline" onPress={() => setAsFollower(true)} />
        </View>
      ) : null}
      <View style={{ padding: 12, gap: 8, backgroundColor: t.bg, minHeight: 240 }}>
        {hist.map((h, i) => {
          if (h.me !== undefined) return <View key={i} style={{ alignSelf: 'flex-end', maxWidth: '80%', backgroundColor: platform === 'facebook' ? '#0084FF' : '#7C3AED', borderRadius: 18, borderBottomRightRadius: 4, paddingHorizontal: 12, paddingVertical: 8 }}><T size={13} c="#fff">{h.me}</T></View>;
          const s = all.find((x) => x.id === h.step); if (!s) return null;
          const last = i === hist.length - 1;
          return (
            <View key={i} style={{ alignSelf: 'flex-start', maxWidth: '86%', gap: 6 }}>
              {s.media_url ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.card, borderRadius: 14, padding: 10, borderWidth: 1, borderColor: t.line }}><Ionicons name={/\.pdf/i.test(s.media_url) ? 'document-text' : 'image'} size={18} color={t.green} /><T size={12} s="mut" lines={1} style={{ flex: 1 }}>{/\.pdf/i.test(s.media_url) ? 'PDF file' : 'Image'}</T></View> : null}
              <View style={{ backgroundColor: t.card, borderRadius: 18, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: t.line, overflow: 'hidden' }}>
                <T size={13} style={{ paddingHorizontal: 12, paddingVertical: 9 }}>{s.text || '…'}</T>
                {s.buttons.map((b, k) => (
                  <Press key={k} onPress={() => last && tapBtn(b)} haptic={false} style={{ borderTopWidth: 1, borderColor: t.line, paddingVertical: 9, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6, opacity: last ? 1 : 0.55 }}>
                    {b.type !== 'step' && b.type !== 'recheck' ? <Ionicons name={b.type === 'call' ? 'call-outline' : b.type === 'whatsapp' ? 'logo-whatsapp' : 'open-outline'} size={14} color={t.blue} /> : null}
                    <T w="s" size={13} c={t.blue}>{b.title || `Button ${k + 1}`}</T>
                  </Press>
                ))}
              </View>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

export default function FlowScreen({ route, navigation }: any) {
  const { t } = useTheme(); const toast = useToast(); const confirm = useConfirm(); const wide = useWide();
  const f0: Flow | undefined = route.params?.flow; const platform: 'instagram' | 'facebook' = f0?.platform ?? route.params?.platform ?? 'instagram';
  const [name, setName] = useState(f0?.name ?? ''); const [any, setAny] = useState<boolean>(f0?.trigger_any ?? false);
  const [kws, setKws] = useState<string[]>(f0?.keywords ?? []); const [kw, setKw] = useState('');
  const [steps, setSteps] = useState<FlowStep[]>(f0?.steps?.length ? f0.steps : [{ id: newId(), text: '', buttons: [] }]);
  const [active, setActive] = useState(f0?.active ?? true); const [busy, setBusy] = useState(false); const [phone, setPhone] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [fo, setFo] = useState<boolean>(!!f0?.followers_only); const [ig, setIg] = useState('');
  const [gate, setGate] = useState<FlowGate | null>(f0?.gate ?? null);
  const toggleFo = (v: boolean) => { setFo(v); if (v && !gate) setGate(defaultGate(ig)); };
  const setGateBtn = (j: number, nb: FlowBtn) => setGate((g) => (g ? { ...g, buttons: g.buttons.map((x, k) => (k === j ? nb : x)) } : g));
  const stepRefs = useRef<Record<string, any>>({});
  useEffect(() => { getMe().then((m) => { setPhone(m.tenant.contact_phone || ''); setIg((m.tenant as any).ig_username || ''); }).catch(() => {}); }, []);

  const addKw = () => { const k = kw.trim(); if (k && !kws.includes(k) && kws.length < 10) setKws([...kws, k]); setKw(''); };
  const setStep = (i: number, s: FlowStep) => setSteps((a) => a.map((x, k) => (k === i ? s : x)));
  const addStep = () => { const s = { id: newId(), text: '', buttons: [] }; setSteps((a) => [...a, s]); return s.id; };
  const delStep = async (i: number) => {
    if (i === 0) return;
    if (!(await confirm({ title: `Delete message ${i + 1}?`, msg: 'Buttons that open it will need a new message.', ok: 'Delete', danger: true }))) return;
    const id = steps[i].id;
    setSteps((a) => a.filter((_, k) => k !== i).map((s) => ({ ...s, buttons: s.buttons.map((b) => (b.type === 'step' && b.step === id ? { ...b, step: '' } : b)) })));
  };
  const applyExample = async () => {
    if (steps.some((s) => s.text.trim()) && !(await confirm({ title: 'Replace with the example?', msg: 'Your current messages will be replaced.', ok: 'Use example' }))) return;
    setSteps(exampleSteps(phone)); if (!name) setName('Plans & offers'); if (!any && !kws.length) setKws(['offer', 'price', 'plan']);
    toast('Example added — edit the text and prices');
  };
  const save = async () => {
    setBusy(true);
    try {
      await api('save_flow', { id: f0?.id, platform, name, trigger_any: any, keywords: kw.trim() ? [...kws, kw.trim()] : kws, steps, active, followers_only: platform === 'instagram' && fo, gate });
      toast('Chat flow saved ✅'); navigation.goBack();
    } catch (e: any) { toast(e.message, false); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!f0 || !(await confirm({ title: 'Delete this chat flow?', ok: 'Delete', danger: true }))) return;
    try { await api('delete_flow', { id: f0.id }); toast('Chat flow deleted'); navigation.goBack(); } catch (e: any) { toast(e.message, false); }
  };

  const setup = (
    <Rise>
      <Card style={{ gap: 12 }}>
        <Field label="Flow name (only you see it)" value={name} onChange={setName} placeholder="e.g. Plans & offers" />
        <T w="b" size={15}>Start this flow when someone sends…</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip on={!any} icon="key-outline" label="These words" onPress={() => setAny(false)} />
          <Chip on={any} icon="chatbubbles-outline" label="Any message" onPress={() => setAny(true)} />
        </View>
        {any ? <T s="mut" size={12}>Starts for any new message (once a day per person). Story replies are handled by your Story rules.</T> : (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {kws.map((k) => <Press key={k} onPress={() => setKws(kws.filter((x) => x !== k))}><Pill label={k + '  ✕'} color={t.green} bg={t.chip} size={13} /></Press>)}
            </View>
            <Field value={kw} onChange={setKw} placeholder="Type a word, e.g. offer, hello, grow"
              right={<Press onPress={addKw}><Ionicons name="add-circle" size={26} color={t.green} /></Press>} />
            <T s="mut" size={12}>Matches whole words in any case: “Offer?” ✅ · “offers” ❌. Add each form you need.</T>
          </>
        )}
        {platform === 'instagram' ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: fo ? t.goldSoft : t.card2, borderRadius: 14, padding: 12 }}>
            <Ionicons name="lock-closed" size={18} color={fo ? t.gold : t.mut} />
            <View style={{ flex: 1 }}>
              <T w="s" size={14}>Only for followers</T>
              <T s="mut" size={12}>{fo ? 'People who don’t follow you get your follow message first.' : 'Off: the flow works for everyone.'}</T>
            </View>
            <Switch value={fo} onValueChange={toggleFo} trackColor={{ true: t.gold, false: t.line }} thumbColor="#fff" />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T w="m" size={14}>Flow is ON</T>
          <Switch value={active} onValueChange={setActive} trackColor={{ true: t.green, false: t.line }} thumbColor="#fff" />
        </View>
      </Card>
    </Rise>
  );

  const gateCard = platform === 'instagram' && fo && gate ? (
    <Rise>
      <Card style={{ gap: 12, borderColor: t.gold, borderWidth: 1.5 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: t.gold, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="lock-closed" size={16} color="#fff" /></View>
          <View style={{ flex: 1 }}><T w="b" size={15}>Follow message</T><T s="mut" size={12}>Sent to people who don’t follow you yet</T></View>
        </View>
        <Field value={gate.text} onChange={(v) => setGate({ ...gate, text: v })} multiline placeholder="🙏 Please follow us to unlock our offers!" />
        <T size={11} c={gate.text.length > 640 ? t.red : t.mut} style={{ marginTop: -6, textAlign: 'right' }}>{gate.text.length}/640</T>
        {gate.buttons.map((b, j) => (
          <ButtonEditor key={j} b={b} i={j} steps={steps} selfIndex={-1} types={GATE_TYPES}
            onChange={(nb) => setGateBtn(j, nb)} onRemove={() => setGate({ ...gate, buttons: gate.buttons.filter((_, k) => k !== j) })} onNewStep={() => {}} />
        ))}
        {gate.buttons.length < 3 ? <Btn small kind="outline" icon="add" title={`Add button (${gate.buttons.length}/3)`} onPress={() => setGate({ ...gate, buttons: [...gate.buttons, { title: '', type: 'url', url: '' }] })} /> : null}
        <T s="mut" size={12}>Keep one “I've followed ✅” button: when tapped, we check again and start your flow if they now follow you.</T>
      </Card>
    </Rise>
  ) : null;

  const editor = (
    <>
      {gateCard}
      {steps.map((s, i) => {
        const shut = open[s.id] === false;
        return (
          <Rise key={s.id} i={Math.min(i, 6)}>
            <View ref={(r) => { stepRefs.current[s.id] = r; }}>
              <Card style={{ gap: 12, borderColor: i === 0 ? t.green : t.line, borderWidth: i === 0 ? 1.5 : 1 }}>
                <Press onPress={() => setOpen((o) => ({ ...o, [s.id]: shut }))} haptic={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: i === 0 ? t.green : t.chip, alignItems: 'center', justifyContent: 'center' }}><T w="b" size={14} c={i === 0 ? t.onGreen : t.green}>{i + 1}</T></View>
                  <View style={{ flex: 1 }}>
                    <T w="b" size={15}>Message {i + 1}{i === 0 ? ' · first message' : ''}</T>
                    {shut ? <T s="mut" size={12} lines={1}>{s.text || 'Empty'} · {s.buttons.length} button{s.buttons.length === 1 ? '' : 's'}</T> : null}
                  </View>
                  {i > 0 ? <Press onPress={() => delStep(i)} haptic={false}><Ionicons name="trash-outline" size={20} color={t.red} /></Press> : null}
                  <Ionicons name={shut ? 'chevron-down' : 'chevron-up'} size={20} color={t.mut} />
                </Press>
                {shut ? null : (
                  <>
                    <Field value={s.text} onChange={(v) => setStep(i, { ...s, text: v })} multiline placeholder={i === 0 ? 'Hello 👋 Which plan would you like to see?' : 'Write the reply for this step…'} />
                    <T size={11} c={s.text.length > 640 ? t.red : t.mut} style={{ marginTop: -6, textAlign: 'right' }}>{s.text.length}/640</T>
                    <Field label="Image or PDF link (optional)" value={s.media_url ?? ''} onChange={(v) => setStep(i, { ...s, media_url: v })} placeholder="https://… .jpg / .png / .pdf" keyboard="url" />
                    {s.buttons.map((b, j) => (
                      <ButtonEditor key={j} b={b} i={j} steps={steps} selfIndex={i}
                        onChange={(nb) => setStep(i, { ...s, buttons: s.buttons.map((x, k) => (k === j ? nb : x)) })}
                        onRemove={() => setStep(i, { ...s, buttons: s.buttons.filter((_, k) => k !== j) })}
                        onNewStep={() => { const id = addStep(); setStep(i, { ...s, buttons: s.buttons.map((x, k) => (k === j ? { ...x, step: id } : x)) }); toast(`Message ${steps.length + 1} added below`); }} />
                    ))}
                    {s.buttons.length < 3 ? <Btn small kind="outline" icon="add" title={`Add button (${s.buttons.length}/3)`} onPress={() => setStep(i, { ...s, buttons: [...s.buttons, { title: '', type: 'step', step: '' }] })} /> : <T s="mut" size={12}>Meta allows up to 3 buttons per message.</T>}
                  </>
                )}
              </Card>
            </View>
          </Rise>
        );
      })}
      <Btn kind="outline" icon="add-circle-outline" title="Add another message" onPress={() => addStep()} />
    </>
  );

  const actions = (
    <View style={{ gap: 10 }}>
      <Btn title="Save chat flow" icon="checkmark" kind="gold" onPress={save} loading={busy} />
      {f0 ? <Btn title="Delete chat flow" icon="trash-outline" kind="red" onPress={del} /> : null}
    </View>
  );
  const preview = <ChatPreview steps={steps} trigger={any ? 'Hi' : (kws[0] ?? 'offer')} platform={platform} gate={platform === 'instagram' && fo ? gate : null} />;
  const tips = (
    <Card style={{ gap: 6 }}>
      <T w="b" size={13}>Good to know</T>
      <T s="mut" size={12}>• Buttons show in the Instagram / Messenger phone app. On a computer, people see numbered options and can reply 1, 2 or 3.</T>
      <T s="mut" size={12}>• Links must start with https://. A PDF link opens the PDF.</T>
      <T s="mut" size={12}>• Replies go out within seconds, only to people who message you first (Meta rule).</T>
    </Card>
  );

  return (
    <Screen narrow={!wide} header={
      <Hero>
        <Press onPress={() => navigation.goBack()} style={{ marginBottom: 8 }}><Ionicons name="arrow-back" size={24} color="#fff" /></Press>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <T w="b" size={24} c="#fff">{f0 ? 'Edit chat flow' : 'New chat flow'}</T>
            <T size={13} c="rgba(255,255,255,0.85)">{platform === 'instagram' ? 'Instagram' : 'Facebook'} DM · messages with buttons, step by step</T>
          </View>
          <Press onPress={applyExample} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99 }}>
            <Ionicons name="sparkles" size={16} color="#FACC15" /><T w="s" size={13} c="#fff">Use example</T>
          </Press>
        </View>
      </Hero>
    }>
      {wide ? (
        <Cols ratio={1.35} left={<>{setup}{editor}{actions}</>} right={<>{preview}{tips}</>} />
      ) : (
        <>{setup}{editor}{preview}{tips}{actions}</>
      )}
    </Screen>
  );
}
