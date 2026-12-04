import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAuth, useTheme, useToast } from '../../context/AppContext';
import { Badge, Body, Button, Card, EmptyState, Field, Loading, Row, Screen, Select } from '../../components/ui';
import * as repo from '../../db/repo';
import { useLoad } from '../../utils/hooks';
import { todayISO, titleCase } from '../../utils/format';
import { isDate } from '../../utils/validate';

const STATUSES = ['Present', 'Absent', 'Late', 'Excused'];

export default function AdminAttendance() {
  const { theme } = useTheme();
  const { user, term } = useAuth();
  const toast = useToast();
  const [course, setCourse] = useState('');
  const [date, setDate] = useState(todayISO());
  const [marks, setMarks] = useState({});
  const [roster, setRoster] = useState([]);
  const [busy, setBusy] = useState(false);

  const { data: courses, loading } = useLoad(() => repo.registeredCourses(term.code), [term.code]);

  useEffect(() => {
    if (!course || !isDate(date)) return;
    (async () => {
      const [r, existing] = await Promise.all([repo.courseRoster(course, term.code), repo.attendanceFor(course, date)]);
      const m = {};
      r.forEach((s) => { m[s.student_id] = 'Present'; });
      existing.forEach((e) => { m[e.student_id] = e.status; });
      setRoster(r); setMarks(m);
    })();
  }, [course, date, term.code]);

  if (loading || !courses) return <Loading />;
  const cycle = (sid) => setMarks((m) => ({ ...m, [sid]: STATUSES[(STATUSES.indexOf(m[sid]) + 1) % STATUSES.length] }));
  const all = (status) => setMarks(Object.fromEntries(roster.map((s) => [s.student_id, status])));
  const save = async () => {
    if (!isDate(date)) return toast.show('Date must be YYYY-MM-DD.', 'error');
    setBusy(true);
    await repo.saveAttendance(course, date, marks, user.full_name);
    setBusy(false); toast.show('Attendance saved');
  };
  const counts = STATUSES.map((s) => `${s[0]}: ${Object.values(marks).filter((v) => v === s).length}`).join('  ·  ');

  return (
    <Screen>
      <Card>
        <Select label="Course" value={course} onChange={setCourse} options={courses.map((c) => ({ value: c.code, label: `${c.code} · ${c.title}` }))} placeholder={courses.length ? 'Select a course' : 'No registered courses yet'} />
        <Field label="Date" value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" style={{ marginBottom: 0 }} />
      </Card>
      {course ? (
        roster.length ? (
          <Card>
            <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
              <Body muted>{counts}</Body>
            </Row>
            <Row style={{ gap: 8, marginBottom: 10 }}>
              <Button small variant="subtle" title="All present" onPress={() => all('Present')} />
              <Button small variant="subtle" title="All absent" onPress={() => all('Absent')} />
            </Row>
            {roster.map((s) => (
              <Pressable key={s.student_id} onPress={() => cycle(s.student_id)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderTopWidth: 1, borderColor: theme.border }}>
                <View><Text style={{ color: theme.text, fontWeight: '700' }}>{titleCase(s.first_name)} {titleCase(s.last_name)}</Text><Text style={{ color: theme.muted, fontSize: 12 }}>{s.index_number}</Text></View>
                <Badge label={marks[s.student_id] || 'Present'} />
              </Pressable>
            ))}
            <Body muted style={{ marginTop: 8 }}>Tap a student to cycle: Present → Absent → Late → Excused.</Body>
            <Button title="Save attendance" icon="check" onPress={save} loading={busy} style={{ marginTop: 14 }} />
          </Card>
        ) : <Card><EmptyState icon="users" title="No students registered" /></Card>
      ) : null}
    </Screen>
  );
}
