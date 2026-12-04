import React from 'react';
import { Text, View } from 'react-native';
import { useAuth, useTheme } from '../context/AppContext';
import { useRouter } from '../navigation/Router';
import { Avatar, Banner, Body, Button, Card, EmptyState, H2, ProgressBar, Row, Screen, StatCard, Loading, Badge } from '../components/ui';
import { Feather } from '@expo/vector-icons';
import * as repo from '../db/repo';
import { useLoad } from '../utils/hooks';
import { greeting, money, fmtDate, titleCase } from '../utils/format';
import { summarise, classify } from '../utils/gpa';
import { RULES } from '../config';

const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function HomeScreen() {
  const { theme } = useTheme();
  const { user, student, term } = useAuth();
  const { navigate } = useRouter();

  const { data, loading, reload } = useLoad(async () => {
    const [results, invoices, registered, requests, news, tt, elig] = await Promise.all([
      repo.getResults(student.student_id),
      repo.getInvoices(student.student_id),
      repo.getRegistered(student.student_id, term.code),
      repo.adminListRequests().then((r) => r.filter((x) => x.student_id === student.student_id)),
      repo.listAnnouncements(3),
      repo.studentTimetable(student, term),
      repo.registrationEligibility(student),
    ]);
    return { results, invoices, registered, requests, news, tt, elig };
  }, [student?.student_id, term?.code]);

  if (loading || !data) return <Loading />;
  const { results, invoices, registered, requests, news, tt, elig } = data;
  const sum = summarise(results);
  const balance = invoices.reduce((a, i) => a + i.balance, 0);
  const regCredits = registered.reduce((a, c) => a + c.credits, 0);
  const open = requests.filter((r) => ['Pending', 'In Review'].includes(r.status)).length;
  const dow = ((new Date().getDay() + 6) % 7) + 1;
  const today = tt.rows.filter((r) => r.day === dow);
  const evalPending = registered.length;

  return (
    <Screen onRefresh={reload}>
      <Card>
        <Row>
          <Avatar name={user.full_name} size={64} />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <Text style={{ color: theme.muted }}>{greeting()},</Text>
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 18 }} numberOfLines={2}>{titleCase(student.first_name)} {titleCase(student.last_name)}</Text>
            <Text style={{ color: theme.muted, fontSize: 12, marginTop: 2 }}>{student.index_number} · {student.level}</Text>
          </View>
        </Row>
        <Text style={{ color: theme.muted, marginTop: 10, fontSize: 13 }}>{student.programme}</Text>
        <Text style={{ color: theme.muted, fontSize: 12 }}>{term.academic_year} · {term.semester}</Text>
      </Card>

      {student.registration_hold ? (
        <Banner tone="danger" icon="lock">A registration hold is on your account. Contact the registry to have it lifted.</Banner>
      ) : null}
      {!registered.length && elig.ok ? (
        <Banner tone="info" icon="clipboard" action={<View style={{ marginTop: 8 }}><Button small title="Register courses" onPress={() => navigate('Registration')} /></View>}>
          Course registration is open for {term.semester}.
        </Banner>
      ) : null}
      {!registered.length && !elig.ok && !student.registration_hold ? (
        <Banner tone="warning" icon="alert-triangle" action={<View style={{ marginTop: 8 }}><Button small variant="outline" title="Go to Fees" onPress={() => navigate('Fees')} /></View>}>
          {elig.reason}
        </Banner>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <StatCard icon="award" label="CGPA" value={results.length ? sum.cgpa.toFixed(2) : '—'} tone="primary" onPress={() => navigate('Results')} />
        <StatCard icon="credit-card" label="Fees balance" value={money(balance)} tone={balance ? 'warning' : 'accent'} onPress={() => navigate('Fees')} />
        <StatCard icon="book-open" label="Credits registered" value={`${regCredits}`} tone="info" onPress={() => navigate('Registration')} />
        <StatCard icon="inbox" label="Open requests" value={`${open}`} tone="accent" />
      </View>

      {results.length ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2 style={{ marginBottom: 0 }}>Academic standing</H2>
            <Badge label={classify(sum.cgpa)} tone="success" />
          </Row>
          <Body muted style={{ marginTop: 6, marginBottom: 8 }}>{sum.credits} credits earned across {sum.terms.length} semesters</Body>
          <ProgressBar value={sum.cgpa} max={4} color={theme.accent} height={10} />
        </Card>
      ) : null}

      <Card>
        <H2>Today’s classes · {DAYS[dow]}</H2>
        {today.length ? today.map((r) => (
          <Row key={r.id} style={{ paddingVertical: 8 }}>
            <View style={{ width: 66 }}><Text style={{ color: theme.primary, fontWeight: '800' }}>{r.start_time}</Text><Text style={{ color: theme.muted, fontSize: 12 }}>{r.end_time}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text, fontWeight: '700' }}>{r.title}</Text>
              <Text style={{ color: theme.muted, fontSize: 12 }}>{r.course_code} · {r.venue}</Text>
            </View>
          </Row>
        )) : <Body muted>No classes today. <Text style={{ color: theme.link }} onPress={() => navigate('Timetable')}>View full timetable</Text></Body>}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2 style={{ marginBottom: 0 }}>Announcements</H2>
          <Feather name="volume-2" size={18} color={theme.muted} />
        </Row>
        {news.length ? news.map((n, i) => (
          <View key={n.id} style={{ paddingTop: 12, marginTop: i ? 12 : 4, borderTopWidth: i ? 1 : 0, borderColor: theme.border }}>
            <Text style={{ color: theme.text, fontWeight: '700' }}>{n.title}</Text>
            <Text style={{ color: theme.muted, fontSize: 12, marginBottom: 4 }}>{fmtDate(n.created_at)}</Text>
            <Body>{n.body}</Body>
          </View>
        )) : <EmptyState icon="volume-2" title="No announcements" />}
      </Card>

      {evalPending ? (
        <Card onPress={() => navigate('Evaluation')}>
          <Row><Feather name="check-square" size={20} color={theme.accent} /><Text style={{ marginLeft: 10, flex: 1, color: theme.text, fontWeight: '700' }}>Complete your lecturer evaluations</Text><Feather name="chevron-right" size={20} color={theme.muted} /></Row>
        </Card>
      ) : null}
    </Screen>
  );
}
