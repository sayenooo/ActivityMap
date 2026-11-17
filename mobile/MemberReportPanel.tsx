import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {REPORT_REASONS, cleanReportDetails} from './reporting';
import type {ReportReason} from './reporting';

type Props = {onSubmit: (reason: ReportReason, details: string) => Promise<void>};

/** Optional, private report flow; the client never writes to the database directly. */
export default function MemberReportPanel({onSubmit}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [reason, setReason] = useState<ReportReason>('harassment');
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (sending || submitted) return;
    setSending(true); setError('');
    try {
      await onSubmit(reason, cleanReportDetails(details));
      setSubmitted(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not send report. Try again.');
    } finally { setSending(false); }
  }

  return <View style={styles.box}>
    <Text style={styles.heading}>Safety</Text>
    {submitted ? <Text accessibilityLiveRegion="polite" style={styles.success}>
      Report recorded privately. Reporting does not automatically block this member.
    </Text> : <>
      <Text style={styles.info}>If this member makes you feel unsafe, you can report them.
        This report is not visible to the member.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Report member"
        onPress={() => { setExpanded(value => !value); setError(''); }}
        style={styles.toggle}><Text style={styles.toggleText}>{expanded ? 'Cancel report' : 'Report member'}</Text></Pressable>
      {expanded && <View style={styles.form}>
        <Text style={styles.label}>Choose a reason</Text>
        <View style={styles.choices}>
          {REPORT_REASONS.map(option => <Pressable key={option.value}
            accessibilityRole="button" accessibilityLabel={`Report reason: ${option.label}`}
            accessibilityState={{selected: reason === option.value}}
            disabled={sending} onPress={() => setReason(option.value)}
            style={[styles.choice, reason === option.value && styles.selected]}>
            <Text style={reason === option.value ? styles.selectedText : styles.choiceText}>{option.label}</Text>
          </Pressable>)}
        </View>
        <Text style={styles.label}>Details (optional, up to 500 characters)</Text>
        <TextInput style={styles.details} value={details} onChangeText={setDetails}
          editable={!sending} maxLength={500} multiline textAlignVertical="top"
          placeholder="What happened? Avoid sharing private contact details."
          accessibilityLabel="Report details" />
        {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel="Submit private report"
          disabled={sending} style={[styles.send, sending && styles.disabled]}
          onPress={() => { void submit(); }}>
          <Text style={styles.sendText}>{sending ? 'Sending…' : 'Submit report'}</Text>
        </Pressable>
      </View>}
    </>}
  </View>;
}

const styles = StyleSheet.create({
  box: {backgroundColor: '#fff8f7', borderRadius: 13, padding: 15, gap: 10,
    borderWidth: 1, borderColor: '#efd9d5'},
  heading: {fontWeight: '800', fontSize: 13, color: '#873d38'},
  info: {fontSize: 12, lineHeight: 19, color: '#795d5b'},
  toggle: {alignSelf: 'flex-start', backgroundColor: '#f6e5e2', padding: 11, borderRadius: 9},
  toggleText: {fontSize: 13, fontWeight: '800', color: '#a3443c'},
  form: {gap: 10},
  label: {fontSize: 12, fontWeight: '700', color: '#774843'},
  choices: {flexDirection: 'row', flexWrap: 'wrap', gap: 7},
  choice: {padding: 9, borderRadius: 8, backgroundColor: '#f3e8e5'},
  selected: {backgroundColor: '#a3443c'},
  choiceText: {fontSize: 12, color: '#87423c', fontWeight: '700'},
  selectedText: {fontSize: 12, color: '#fff', fontWeight: '700'},
  details: {minHeight: 90, backgroundColor: '#fff', borderRadius: 9,
    borderWidth: 1, borderColor: '#e0c5c0', padding: 10, fontSize: 13},
  send: {alignSelf: 'flex-start', backgroundColor: '#a3443c', padding: 12, borderRadius: 9},
  sendText: {color: '#fff', fontSize: 13, fontWeight: '800'},
  error: {fontSize: 12, color: '#ae3333'},
  success: {fontSize: 12, color: '#366c4f', lineHeight: 19},
  disabled: {opacity: 0.55},
});
