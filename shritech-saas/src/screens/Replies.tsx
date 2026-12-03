import React, { useCallback, useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Btn, Card, Empty, Hero, Pill, Press, Rise, Screen, Seg, SectionTitle, Skel, T, useToast } from '../ui';
import { useTheme } from '../theme';
import { api } from '../api';
import { getMe, featOf, fk, anyReplies } from '../data';
import type { Features, Flow, FlowLog, LogItem, Rule } from '../types';

const ago = (iso: string) => { const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000)); return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
type Kind = 'comment' | 'story' | 'flow';
type Plat = 'instagram' | 'facebook';

const SUB: Record<Kind, string> = {
  comment: 'Someone comments a keyword → we reply and send your message in DM',
  story: 'Someone replies to your story → we send your message in DM',
  flow: 'A chatbot in DM: your message with buttons, step by step',
};

export default function Replies({ navigation }: any) {
  const { t } = useTheme(); const toast = useToast();
  const [feats, setFeats] = useState<Features | null>(null); const [flowReady, setFlowReady] = useState(true);
  const [trig, setTrig] = useState<Kind>('comment'); const [plat, setPlat] = useState<Plat>('instagram');
  const [rules, setRules] = useState<Rule[]>([]); const [log, setLog] = useState<LogItem[]>([]);
  const [flows, setFlows] = useState<Flow[]>([]); const [flog, setFlog] = useState<FlowLog[]>([]);
  const [loading, setLoading] = useState(true); const [ref, setRef] = useState(false);

  useFocusEffect(useCallback(() => { getMe(true).then((m) => { setFeats(featOf(m)); setFlowReady(m.tenant.flow_ready !== false); }).catch(() => {}); }, []));
  const plats: Plat[] = feats ? (['instagram', 'facebook'] as Plat[]).filter((p) => feats[fk(p, 'comment')] || feats[fk(p, 'story')] || feats[fk(p, 'flow')]) : [];
  const kinds: Kind[] = feats ? (['comment', 'story', 'flow'] as Kind[]).filter((k) => feats[fk(plat, k)]) : [];
  // keep the selection on something that is allowed
  useEffect(() => { if (feats && plats.length && !plats.includes(plat)) setPlat(plats[0]); }, [feats, plats.join()]);
  useEffect(() => { if (feats && kinds.length && !kinds.includes(trig)) setTrig(kinds[0]); }, [feats, kinds.join()]);
  const ok = !!feats && plats.includes(plat) && kinds.includes(trig);

  const load = useCallback(async (pull = false) => {
    if (!ok) { setLoading(false); return; }
    if (pull) setRef(true);
    try {
      if (trig === 'flow') { const [f, l] = await Promise.all([api<Flow[]>('list_flows', { platform: plat }), api<FlowLog[]>('flow_log', { platform: plat })]); setFlows(f); setFlog(l); }
      else { const [r, l] = await Promise.all([api<Rule[]>('list_rules', { platform: plat, trigger: trig }), api<LogItem[]>('comment_log', { platform: plat, trigger: trig })]); setRules(r); setLog(l); }
    } catch { } finally { setLoading(false); setRef(false); }
  }, [plat, trig, ok]);
  useFocusEffect(useCallback(() => { setLoading(true); load(); }, [load]));

  const toggle = async (r: Rule, v: boolean) => {
    setRules((x) => x.map((y) => (y.id === r.id ? { ...y, active: v } : y)));
    try { await api('toggle_rule', { id: r.id, active: v }); toast(v ? 'Auto reply is ON' : 'Auto reply paused'); } catch (e: any) { toast(e.message, false); load(); }
  };
  const toggleFlow = async (f: Flow, v: boolean) => {
    setFlows((x) => x.map((y) => (y.id === f.id ? { ...y, active: v } : y)));
    try { await api('toggle_flow', { id: f.id, active: v }); toast(v ? 'Chat flow is ON' : 'Chat flow paused'); } catch (e: any) { toast(e.message, false); load(); }
  };
  const newFlow = () => navigation.navigate('Flow', { platform: plat });

  if (feats && !anyReplies(feats)) return (
    <Screen narrow header={<Hero><T w="b" size={24} c="#fff">Auto replies</T></Hero>}>
      <Card><Empty icon="lock-closed-outline" title="Not active for your account" sub="Auto replies and chat flow can be turned on by ShriTech. 📞 99936 15146" /></Card>
    </Screen>
  );

  return (
    <Screen narrow onRefresh={() => load(true)} refreshing={ref} header={
      <Hero>
        <T w="b" size={24} c="#fff">Auto replies</T>
        <T size={13} c="rgba(255,255,255,0.85)">{SUB[trig]}</T>
      </Hero>
    }>
      {!feats ? <><Skel h={48} /><Skel h={48} /><Skel h={110} /></> : (
        <>
          {plats.length > 1 ? <Rise><Seg items={plats.map((p) => ({ v: p, label: p === 'instagram' ? 'Instagram' : 'Facebook', icon: (p === 'instagram' ? 'logo-instagram' : 'logo-facebook') as any }))} value={plat} onChange={setPlat} /></Rise> : null}
          {kinds.length > 1 ? <Rise i={1}><Seg items={kinds.map((k) => ({ v: k, label: k === 'comment' ? 'Comments' : k === 'story' ? (plat === 'facebook' ? 'Messages' : 'Stories') : 'Chat flow', icon: (k === 'comment' ? 'chatbubble-ellipses-outline' : k === 'story' ? 'albums-outline' : 'git-network-outline') as any }))} value={trig} onChange={setTrig} /></Rise> : null}
          {plats.length === 1 || kinds.length === 1 ? (
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {plats.length === 1 ? <Pill label={plat === 'instagram' ? 'Instagram' : 'Facebook'} icon={plat === 'instagram' ? 'logo-instagram' : 'logo-facebook'} color={t.green} bg={t.chip} size={12} /> : null}
              {kinds.length === 1 ? <Pill label={trig === 'comment' ? 'Comments' : trig === 'story' ? 'Story replies' : 'Chat flow'} color={t.green} bg={t.chip} size={12} /> : null}
            </View>
          ) : null}

          {trig === 'flow' ? (
            <>
              {!flowReady ? (
                <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', borderColor: t.gold, borderWidth: 1.5 }}>
                  <Ionicons name="construct-outline" size={22} color={t.gold} />
                  <T size={13} style={{ flex: 1 }}>You can build your flows now. ShriTech is finishing the one-time Meta connection — replies start as soon as it’s done.</T>
                </Card>
              ) : null}
              <SectionTitle title="Your chat flows" action="+ New flow" onAction={newFlow} />
              {loading ? <><Skel h={110} /><Skel h={110} /></> : flows.length === 0 ? (
                <Card style={{ gap: 12 }}>
                  <Empty icon="git-network-outline" title="No chat flow yet" sub="Example: someone sends “offer” → you send 3 buttons → they tap one → you send the next message." />
                  <Btn title="Create your first flow" icon="add" onPress={newFlow} />
                </Card>
              ) : flows.map((f, i) => (
                <Rise key={f.id} i={i}>
                  <Press onPress={() => navigation.navigate('Flow', { flow: f, platform: plat })}>
                    <Card style={{ gap: 10, opacity: f.active ? 1 : 0.65 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="git-network" size={20} color={t.green} /></View>
                        <View style={{ flex: 1 }}><T w="b" size={15} lines={1}>{f.name}</T><T s="mut" size={12}>{f.steps.length} message{f.steps.length === 1 ? '' : 's'} · {f.steps.reduce((n, s) => n + s.buttons.length, 0)} button{f.steps.reduce((n, s) => n + s.buttons.length, 0) === 1 ? '' : 's'}</T></View>
                        <Switch value={f.active} onValueChange={(v) => toggleFlow(f, v)} trackColor={{ true: t.green, false: t.line }} thumbColor="#fff" />
                      </View>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        {f.followers_only ? <Pill label="🔒 Followers only" color={t.gold} bg={t.goldSoft} size={12} /> : null}
                        <T s="mut" size={12}>Starts on:</T>
                        {(f.trigger_any ? ['Any message'] : f.keywords).map((k) => <Pill key={k} label={k} color={f.trigger_any ? t.gold : t.green} bg={f.trigger_any ? t.goldSoft : t.chip} size={12} />)}
                      </View>
                      <T size={13} lines={2} s="mut">“{f.steps[0]?.text}”</T>
                    </Card>
                  </Press>
                </Rise>
              ))}
              <SectionTitle title="Recent chats" />
              {loading ? <Skel h={60} /> : flog.length === 0 ? <Card><Empty icon="pulse-outline" title="No chats yet" sub="When someone starts a flow or taps a button, it shows here." /></Card> : (
                <Card pad={6}>
                  {flog.slice(0, 20).map((l, i) => (
                    <View key={l.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 10, borderBottomWidth: i < Math.min(flog.length, 20) - 1 ? 1 : 0, borderColor: t.line }}>
                      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: l.event === 'tap' ? t.goldSoft : t.chip, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={l.event === 'tap' ? 'hand-left-outline' : 'chatbubble-outline'} size={17} color={l.event === 'tap' ? t.gold : t.green} /></View>
                      <View style={{ flex: 1 }}>
                        <T w="s" size={13} lines={1}>{l.username ? (plat === 'instagram' ? '@' : '') + l.username : 'Someone'} <T s="mut" size={12}>{l.event === 'tap' ? 'tapped' : l.event === 'gate' ? 'was asked to follow' : l.event === 'unlock' ? 'followed & unlocked 🎉' : 'started'}</T></T>
                        <T s="mut" size={12} lines={1}>“{l.input}” · {l.flow_name ?? 'flow'} · {ago(l.created_at)}</T>
                      </View>
                      <Ionicons name={l.status === 'sent' ? 'checkmark-done-circle' : l.status === 'failed' ? 'alert-circle' : 'time-outline'} size={22} color={l.status === 'sent' ? t.green : l.status === 'failed' ? t.red : t.gold} />
                    </View>
                  ))}
                </Card>
              )}
            </>
          ) : (
            <>
              <SectionTitle title="Your rules" action="+ Add rule" onAction={() => navigation.navigate('Rule', { platform: plat, trigger: trig })} />
              {loading ? <><Skel h={110} /><Skel h={110} /></> : rules.length === 0 ? (
                <Card><Empty icon="chatbubbles-outline" title="No rules yet" sub="Add a keyword like “price” and the message to send." /><Btn title="Add your first rule" icon="add" onPress={() => navigation.navigate('Rule', { platform: plat, trigger: trig })} /></Card>
              ) : rules.map((r, i) => (
                <Rise key={r.id} i={i}>
                  <Press onPress={() => navigation.navigate('Rule', { rule: r, platform: plat, trigger: trig })}>
                    <Card style={{ gap: 10, opacity: r.active ? 1 : 0.65 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 }}>
                          {(r.keywords.length ? r.keywords : ['Any story reply']).map((k) => <Pill key={k} label={k} color={t.green} bg={t.chip} size={12} />)}
                        </View>
                        <Switch value={r.active} onValueChange={(v) => toggle(r, v)} trackColor={{ true: t.green, false: t.line }} thumbColor="#fff" />
                      </View>
                      <T size={13} lines={3}>{r.message}</T>
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Ionicons name="mail-outline" size={14} color={t.mut} /><T s="mut" size={12}>Private message</T></View>
                        {r.reply_public ? <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Ionicons name="chatbubble-outline" size={14} color={t.mut} /><T s="mut" size={12}>Public reply</T></View> : null}
                        {r.active_till ? <T s="mut" size={12}>till {r.active_till}</T> : null}
                      </View>
                    </Card>
                  </Press>
                </Rise>
              ))}
              <SectionTitle title="Recent activity" />
              {loading ? <Skel h={60} /> : log.length === 0 ? <Card><Empty icon="pulse-outline" title="No activity yet" sub="Matched comments will appear here." /></Card> : (
                <Card pad={6}>
                  {log.slice(0, 15).map((l, i) => (
                    <View key={l.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 10, borderBottomWidth: i < Math.min(log.length, 15) - 1 ? 1 : 0, borderColor: t.line }}>
                      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: t.chip, alignItems: 'center', justifyContent: 'center' }}><T w="b" size={15} c={t.green}>{(l.from_username ?? '?')[0]?.toUpperCase()}</T></View>
                      <View style={{ flex: 1 }}>
                        <T w="s" size={13} lines={1}>@{l.from_username ?? 'someone'}</T>
                        <T s="mut" size={12} lines={1}>“{l.comment_text}” · {ago(l.created_at)}</T>
                      </View>
                      <Ionicons name={l.dm_status === 'sent' ? 'checkmark-done-circle' : 'time-outline'} size={22} color={l.dm_status === 'sent' ? t.green : t.gold} />
                    </View>
                  ))}
                </Card>
              )}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
