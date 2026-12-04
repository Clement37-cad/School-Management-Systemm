import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth, useTheme, useToast } from '../context/AppContext';
import { Badge, Body, BarChart, Button, Card, Chips, EmptyState, H2, Loading, Row, Screen, StatCard } from '../components/ui';
import * as repo from '../db/repo';
import { useLoad } from '../utils/hooks';
import { summarise, classify, isFail } from '../utils/gpa';
import { transcriptHTML } from '../utils/documents';
import { sharePDF } from '../utils/share';

export default function ResultsScreen() {
  const { theme } = useTheme();
  const { student } = useAuth();
  const toast = useToast();
  const [term, setTerm] = useState(null);
  const { data, loading, reload } = useLoad(() => repo.getResults(student.student_id), [student.student_id]);
  if (loading || !data) return <Loading />;
  if (!data.length) return <Screen><Card><EmptyState icon="bar-chart-2" title="No results yet" message="Results will appear here once they are published." /></Card></Screen>;

  const sum = summarise(data);
  const active = sum.terms.find((t) => t.term === (term || sum.terms[sum.terms.length - 1].term));
  const exportPdf = async () => {
    try { await sharePDF(transcriptHTML(student, sum), 'Transcript'); } catch (e) { toast.show('Could not create the transcript on this device.', 'error'); }
  };

  return (
    <Screen onRefresh={reload}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <StatCard icon="award" label="CGPA" value={sum.cgpa.toFixed(2)} tone="primary" />
        <StatCard icon="book-open" label="Credits earned" value={String(sum.credits)} tone="info" />
        <StatCard icon="star" label="Classification" value={classify(sum.cgpa)} tone="accent" />
      </View>

      <Card>
        <H2>GPA trend</H2>
        <BarChart data={sum.terms.map((t) => ({ label: t.term.replace('/20', '/').replace('-', ' S'), value: t.gpa }))} max={4} format={(v) => v.toFixed(2)} color={theme.accent} />
      </Card>

      <Chips options={sum.terms.map((t) => ({ value: t.term, label: t.term }))} value={active.term} onChange={setTerm} />

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2 style={{ marginBottom: 0 }}>{active.term}</H2>
          <Text style={{ color: theme.text }}>GPA <Text style={{ fontWeight: '800' }}>{active.gpa.toFixed(2)}</Text> · CGPA <Text style={{ fontWeight: '800' }}>{active.cgpa.toFixed(2)}</Text></Text>
        </Row>
        <View style={{ marginTop: 10 }}>
          <Row style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: theme.border }}>
            <Text style={{ flex: 1, color: theme.muted, fontSize: 12, fontWeight: '700' }}>COURSE</Text>
            <Text style={{ width: 40, color: theme.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>CR</Text>
            <Text style={{ width: 44, color: theme.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>SCORE</Text>
            <Text style={{ width: 46, color: theme.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' }}>GRADE</Text>
          </Row>
          {active.rows.map((r) => (
            <Row key={r.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: theme.border }}>
              <View style={{ flex: 1, paddingRight: 6 }}>
                <Text style={{ color: theme.text, fontWeight: '600' }}>{r.course_title}</Text>
                <Text style={{ color: theme.muted, fontSize: 12 }}>{r.course_code} · CA {r.ca_score} + Exam {r.exam_score}</Text>
              </View>
              <Text style={{ width: 40, textAlign: 'center', color: theme.text }}>{r.credits}</Text>
              <Text style={{ width: 44, textAlign: 'center', color: theme.text }}>{r.total}</Text>
              <View style={{ width: 46, alignItems: 'center' }}><Badge label={r.grade} tone={isFail(r) ? 'danger' : 'success'} /></View>
            </Row>
          ))}
        </View>
      </Card>
      <Button title="Download transcript (PDF)" icon="download" variant="outline" onPress={exportPdf} />
    </Screen>
  );
}
