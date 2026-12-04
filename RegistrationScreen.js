import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth, useTheme, useToast } from '../context/AppContext';
import { useRouter } from '../navigation/Router';
import { Banner, Badge, Body, Button, Card, Check, EmptyState, H2, Loading, ProgressBar, Row, Screen } from '../components/ui';
import * as repo from '../db/repo';
import { useLoad } from '../utils/hooks';
import { RULES } from '../config';
import { registrationSlipHTML } from '../utils/documents';
import { sharePDF } from '../utils/share';

export default function RegistrationScreen() {
  const { theme } = useTheme();
  const { user, student, term } = useAuth();
  const { navigate } = useRouter();
  const toast = useToast();
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data, loading, reload } = useLoad(async () => {
    const [offered, registered, elig] = await Promise.all([
      repo.getOfferedCourses(student, term),
      repo.getRegistered(student.student_id, term.code),
      repo.registrationEligibility(student),
    ]);
    return { offered, registered, elig };
  }, [student.student_id, term.code]);

  useEffect(() => {
    if (data && selected === null) setSelected(new Set(data.registered.length ? data.registered.map((c) => c.code) : data.offered.map((c) => c.code)));
  }, [data]);

  if (loading || !data || !selected) return <Loading />;
  const { offered, registered, elig } = data;
  const credits = offered.filter((c) => selected.has(c.code)).reduce((a, c) => a + c.credits, 0);
  const valid = credits >= RULES.minCredits && credits <= RULES.maxCredits;
  const toggle = (code) => setSelected((s) => { const n = new Set(s); n.has(code) ? n.delete(code) : n.add(code); return n; });

  const save = async () => {
    setBusy(true);
    const res = await repo.saveRegistration(student, user.id, [...selected], term.code);
    setBusy(false);
    if (!res.ok) return toast.show(res.error, 'error');
    toast.show(`Registered ${selected.size} courses (${res.credits} credits)`);
    reload();
  };
  const printSlip = async () => {
    try { await sharePDF(registrationSlipHTML(student, term.code, registered), 'Registration slip'); }
    catch (e) { toast.show('Could not create the slip on this device.', 'error'); }
  };

  return (
    <Screen onRefresh={reload}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View><H2 style={{ marginBottom: 2 }}>{term.semester}</H2><Body muted>{term.academic_year} · {student.level}</Body></View>
          <Badge label={registered.length ? 'Registered' : 'Not registered'} tone={registered.length ? 'success' : 'warning'} />
        </Row>
        <View style={{ marginTop: 14 }}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <Body muted>Fees paid</Body><Text style={{ color: theme.text, fontWeight: '700' }}>{elig.pct}% (min {RULES.minPaymentPercent}%)</Text>
          </Row>
          <ProgressBar value={elig.pct} color={elig.pct >= RULES.minPaymentPercent ? theme.accent : theme.warning} />
        </View>
      </Card>

      {!elig.ok ? (
        <Banner tone="danger" icon="lock" action={elig.pct < RULES.minPaymentPercent && !student.registration_hold ? <View style={{ marginTop: 8 }}><Button small title="Pay fees" onPress={() => navigate('Fees')} /></View> : null}>
          {elig.reason}
        </Banner>
      ) : null}

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <H2 style={{ marginBottom: 0 }}>Courses offered</H2>
          <Text style={{ color: valid ? theme.success : theme.danger, fontWeight: '800' }}>{credits} credits</Text>
        </Row>
        <Body muted style={{ marginBottom: 6 }}>Allowed load: {RULES.minCredits}–{RULES.maxCredits} credits</Body>
        {offered.length ? offered.map((c) => (
          <View key={c.code} style={{ borderTopWidth: 1, borderColor: theme.border }}>
            <Check checked={selected.has(c.code)} onPress={() => toggle(c.code)} disabled={!elig.ok} label={`${c.code} · ${c.title}`} sub={`${c.credits} credits · ${c.type} · ${c.lecturer}`} />
          </View>
        )) : <EmptyState icon="book" title="No courses offered" message="No courses are set up for your programme and level this semester." />}
        <Button title={registered.length ? 'Update registration' : 'Submit registration'} icon="check" onPress={save} disabled={!elig.ok || !valid} loading={busy} style={{ marginTop: 14 }} />
      </Card>

      {registered.length ? (
        <Card>
          <H2>Registered courses</H2>
          {registered.map((c) => (
            <Row key={c.code} style={{ paddingVertical: 8, justifyContent: 'space-between' }}>
              <Text style={{ flex: 1, color: theme.text }}>{c.code} · {c.title}</Text>
              <Text style={{ color: theme.muted }}>{c.credits} cr</Text>
            </Row>
          ))}
          <Button title="Print registration slip" variant="outline" icon="printer" onPress={printSlip} style={{ marginTop: 12 }} />
        </Card>
      ) : null}
    </Screen>
  );
}
