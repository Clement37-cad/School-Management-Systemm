import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useAuth, useTheme, useToast } from '../context/AppContext';
import { Avatar, Badge, Body, Button, Card, Field, InfoRow, Screen, Tabs, Banner } from '../components/ui';
import * as repo from '../db/repo';
import { fmtDate } from '../utils/format';
import { RULES, SCHOOLS } from '../config';
import { passwordIssues, passwordStrength } from '../utils/security';

export default function ProfileScreen() {
  const { theme } = useTheme();
  const { user, student, refresh } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('Personal');
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ email: student.email || '', phone: student.phone || '', address: student.address || '', guardian_name: student.guardian_name || '', guardian_phone: student.guardian_phone || '' });
  const [pw, setPw] = useState({ old: '', next: '', confirm: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  const saveContact = async () => {
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) return toast.show('Enter a valid e-mail address.', 'error');
    if (f.phone && !/^[0-9+ ]{9,15}$/.test(f.phone)) return toast.show('Enter a valid phone number.', 'error');
    setBusy(true);
    await repo.updateContact(student.student_id, user.id, f);
    await refresh();
    setBusy(false); setEdit(false);
    toast.show('Contact details updated');
  };

  const changePw = async () => {
    const issues = passwordIssues(pw.next, RULES.minPasswordLength);
    if (!pw.old) return setErr('Enter your current password.');
    if (issues.length) return setErr(`New password needs ${issues.join(', ')}.`);
    if (pw.next !== pw.confirm) return setErr('Passwords do not match.');
    setBusy(true); setErr('');
    const res = await repo.changePassword(user.id, pw.old, pw.next);
    setBusy(false);
    if (!res.ok) return setErr(res.error);
    setPw({ old: '', next: '', confirm: '' });
    await refresh();
    toast.show('Password changed');
  };
  const strength = passwordStrength(pw.next);
  const sc = [theme.danger, theme.danger, theme.warning, theme.accent, theme.success][strength];

  return (
    <Screen>
      <Card>
        <Avatar name={user.full_name} size={84} />
        <Text style={{ color: theme.text, fontSize: 26, fontWeight: '800', marginTop: 10, marginBottom: 12 }}>{student.last_name} {student.first_name}</Text>
        <Tabs tabs={['Personal', 'Programme', 'Security']} active={tab} onChange={setTab} />

        {tab === 'Personal' && (
          <View>
            <InfoRow label="Title" value={student.title} />
            <InfoRow label="Last Name" value={student.last_name} />
            <InfoRow label="Middle Name" value={student.middle_name} />
            <InfoRow label="First Name" value={student.first_name} />
            <InfoRow label="Gender" value={student.gender} />
            <InfoRow label="Date of Birth" value={fmtDate(student.dob)} />
            <InfoRow label="Nationality" value={student.nationality} />
            {!edit ? (
              <>
                <InfoRow label="E-mail" value={student.email} />
                <InfoRow label="Phone" value={student.phone} />
                <InfoRow label="Address" value={student.address} />
                <InfoRow label="Guardian" value={student.guardian_name} />
                <InfoRow label="Guardian Phone" value={student.guardian_phone} last />
                <Button title="Edit contact details" variant="outline" icon="edit-2" onPress={() => setEdit(true)} style={{ marginTop: 12 }} />
              </>
            ) : (
              <View style={{ marginTop: 14 }}>
                <Field label="E-mail" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
                <Field label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
                <Field label="Address" value={f.address} onChangeText={set('address')} />
                <Field label="Guardian name" value={f.guardian_name} onChangeText={set('guardian_name')} />
                <Field label="Guardian phone" value={f.guardian_phone} onChangeText={set('guardian_phone')} keyboardType="phone-pad" />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button title="Save" onPress={saveContact} loading={busy} style={{ flex: 1 }} />
                  <Button title="Cancel" variant="subtle" onPress={() => setEdit(false)} style={{ flex: 1 }} />
                </View>
              </View>
            )}
          </View>
        )}

        {tab === 'Programme' && (
          <View>
            <InfoRow label="Index Number" value={student.index_number} />
            <InfoRow label="Student ID" value={student.student_id} />
            <InfoRow label="Programme" value={student.programme} />
            <InfoRow label="School" value={SCHOOLS[student.school] || student.school} />
            <InfoRow label="Level" value={student.level} />
            <InfoRow label="Hall of Residence" value={student.hall} />
            <InfoRow label="Admission Type" value={student.admission_type} />
            <InfoRow label="Enrollment Year" value={String(student.enrollment_year || '')} />
            <View style={{ paddingVertical: 12 }}>
              <Text style={{ color: theme.muted, fontSize: 14, marginBottom: 6 }}>Registration status</Text>
              <Badge label={student.registration_hold ? 'Hold' : 'Cleared'} tone={student.registration_hold ? 'danger' : 'success'} />
            </View>
          </View>
        )}

        {tab === 'Security' && (
          <View style={{ marginTop: 8 }}>
            <Body muted style={{ marginBottom: 12 }}>Last sign-in: {user.last_login ? fmtDate(user.last_login) : '—'}</Body>
            <Field label="Current password" secure value={pw.old} onChangeText={(v) => setPw({ ...pw, old: v })} autoCapitalize="none" />
            <Field label="New password" secure value={pw.next} onChangeText={(v) => setPw({ ...pw, next: v })} autoCapitalize="none" hint={`At least ${RULES.minPasswordLength} characters with a letter and a number`} />
            {pw.next ? <View style={{ height: 5, borderRadius: 3, backgroundColor: theme.border, marginTop: -8, marginBottom: 14 }}><View style={{ width: `${(strength / 4) * 100}%`, height: '100%', borderRadius: 3, backgroundColor: sc }} /></View> : null}
            <Field label="Confirm new password" secure value={pw.confirm} onChangeText={(v) => setPw({ ...pw, confirm: v })} autoCapitalize="none" error={err} />
            <Button title="Change password" onPress={changePw} loading={busy} />
          </View>
        )}
      </Card>
    </Screen>
  );
}
