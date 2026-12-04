import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth, useTheme, useToast } from '../context/AppContext';
import { Badge, Banner, Body, Button, Card, EmptyState, Field, H2, Loading, ProgressBar, Row, Screen, Sheet, Stars } from '../components/ui';
import * as repo from '../db/repo';
import { useLoad } from '../utils/hooks';
import { useRouter } from '../navigation/Router';

const QUESTIONS = [
  'The lecturer covered the course content clearly.',
  'Lectures started and ended on time.',
  'The lecturer was available for consultation.',
  'Assessments were fair and matched what was taught.',
  'Overall, I would rate this course as',
];

export default function EvaluationScreen() {
  const { theme } = useTheme();
  const { user, student, term } = useAuth();
  const { navigate } = useRouter();
  const toast = useToast();
  const [active, setActive] = useState(null);
  const [ratings, setRatings] = useState([0, 0, 0, 0, 0]);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const { data, loading, reload } = useLoad(async () => ({
    courses: await repo.getRegistered(student.student_id, term.code),
    done: await repo.listEvaluations(student.student_id, term.code),
  }), [student.student_id, term.code]);
  if (loading || !data) return <Loading />;
  const doneSet = new Set(data.done.map((d) => d.course_code));
  const finished = data.courses.filter((c) => doneSet.has(c.code)).length;

  const open = (c) => { setActive(c); setRatings([0, 0, 0, 0, 0]); setComment(''); };
  const submit = async () => {
    if (ratings.some((r) => r === 0)) return toast.show('Please answer every question.', 'error');
    setBusy(true);
    await repo.saveEvaluation(student.student_id, user.id, active.code, term.code, ratings, comment.trim());
    setBusy(false); setActive(null);
    toast.show('Thank you! Evaluation submitted (anonymous to lecturers).'); reload();
  };

  if (!data.courses.length) return (
    <Screen><Card><EmptyState icon="check-square" title="Nothing to evaluate" message="Register your courses to evaluate lecturers." action={<Button title="Go to Registration" onPress={() => navigate('Registration')} small />} /></Card></Screen>
  );

  return (
    <Screen onRefresh={reload}>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}><H2 style={{ marginBottom: 4 }}>{term.semester} evaluation</H2><Text style={{ color: theme.text, fontWeight: '800' }}>{finished}/{data.courses.length}</Text></Row>
        <ProgressBar value={finished} max={data.courses.length} height={10} />
        <Body muted style={{ marginTop: 8 }}>Your responses are anonymous and used to improve teaching quality.</Body>
      </Card>
      {data.courses.map((c) => (
        <Card key={c.code} onPress={doneSet.has(c.code) ? undefined : () => open(c)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={{ color: theme.text, fontWeight: '800' }}>{c.title}</Text>
              <Text style={{ color: theme.muted, fontSize: 12 }}>{c.code} · {c.lecturer}</Text>
            </View>
            {doneSet.has(c.code) ? <Badge label="Completed" /> : <Badge label="Pending" />}
          </Row>
        </Card>
      ))}
      <Sheet visible={!!active} onClose={() => setActive(null)} title={active ? active.title : ''} footer={<Button title="Submit evaluation" onPress={submit} loading={busy} />}>
        {QUESTIONS.map((q, i) => (
          <View key={q} style={{ marginBottom: 18 }}>
            <Text style={{ color: theme.text, fontWeight: '600', marginBottom: 8 }}>{i + 1}. {q}</Text>
            <Stars value={ratings[i]} onChange={(v) => setRatings((r) => r.map((x, j) => (j === i ? v : x)))} />
          </View>
        ))}
        <Field label="Comments (optional)" multiline value={comment} onChangeText={setComment} />
      </Sheet>
    </Screen>
  );
}
