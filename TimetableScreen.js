import React from 'react';
import { Text, View } from 'react-native';
import { useAuth, useTheme } from '../context/AppContext';
import { Banner, Body, Card, EmptyState, H2, Loading, ProgressBar, Row, Screen } from '../components/ui';
import * as repo from '../db/repo';
import { useLoad } from '../utils/hooks';

const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function TimetableScreen() {
  const { theme } = useTheme();
  const { student, term } = useAuth();
  const { data, loading, reload } = useLoad(async () => ({
    tt: await repo.studentTimetable(student, term),
    att: await repo.attendanceSummary(student.student_id),
  }), [student.student_id, term.code]);
  if (loading || !data) return <Loading />;
  const { tt, att } = data;
  const days = [1, 2, 3, 4, 5].map((d) => ({ d, rows: tt.rows.filter((r) => r.day === d) })).filter((x) => x.rows.length);

  return (
    <Screen onRefresh={reload}>
      {!tt.registered ? <Banner tone="info" icon="info">You have not registered yet. Showing the timetable for your programme and level.</Banner> : null}
      {days.length ? days.map(({ d, rows }) => (
        <Card key={d}>
          <H2>{DAYS[d]}</H2>
          {rows.map((r) => (
            <Row key={r.id} style={{ paddingVertical: 8 }}>
              <View style={{ width: 70 }}><Text style={{ color: theme.primary, fontWeight: '800' }}>{r.start_time}</Text><Text style={{ color: theme.muted, fontSize: 12 }}>{r.end_time}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>{r.title}</Text>
                <Text style={{ color: theme.muted, fontSize: 12 }}>{r.course_code} · {r.venue} · {r.lecturer}</Text>
              </View>
            </Row>
          ))}
        </Card>
      )) : <Card><EmptyState icon="clock" title="No timetable yet" /></Card>}
      {att.length ? (
        <Card>
          <H2>Attendance</H2>
          {att.map((a) => {
            const pct = Math.round((a.attended / a.total) * 100);
            return (
              <View key={a.course_code} style={{ marginBottom: 12 }}>
                <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}><Body>{a.course_code}</Body><Text style={{ color: pct < 75 ? theme.danger : theme.success, fontWeight: '800' }}>{pct}%</Text></Row>
                <ProgressBar value={pct} color={pct < 75 ? theme.danger : theme.accent} />
              </View>
            );
          })}
          <Body muted>A minimum of 75% attendance is required to sit examinations.</Body>
        </Card>
      ) : null}
    </Screen>
  );
}
