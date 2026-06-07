import DateTimePicker from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const fileUri = FileSystem.documentDirectory + 'playerInnings.json';

type Inning = {
  match: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  notOut: boolean;
  date: string;
  strikeRate: string;
};

export default function CricketScoreTracker() {
  const [playerName, setPlayerName] = useState('');
  const [inningsList, setInningsList] = useState<Inning[]>([]);
  const [modalVisible, setModalVisible] = useState(false);

  const [matchLabel, setMatchLabel] = useState('');
  const [runs, setRuns] = useState('');
  const [balls, setBalls] = useState('');
  const [fours, setFours] = useState('');
  const [sixes, setSixes] = useState('');
  const [notOut, setNotOut] = useState(false);
  const [matchDate, setMatchDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const calculateStrikeRate = (r: number, b: number): string => {
    if (b === 0) return '0.00';
    return ((r / b) * 100).toFixed(2);
  };

  const calculateSummaryStats = () => {
    let totalRuns = 0, totalInnings = 0, notOuts = 0, fifties = 0, hundreds = 0, totalBalls = 0;
    inningsList.forEach(inning => {
      totalRuns += inning.runs;
      totalBalls += inning.balls;
      totalInnings++;
      if (inning.notOut) notOuts++;
      if (inning.runs >= 100) hundreds++;
      else if (inning.runs >= 50) fifties++;
    });
    const dismissals = totalInnings - notOuts;
    const average = dismissals === 0 ? totalRuns : (totalRuns / dismissals).toFixed(2);
    const strikeRate = totalBalls === 0 ? '0.00' : ((totalRuns / totalBalls) * 100).toFixed(2);
    return { totalRuns, average, fifties, hundreds, strikeRate };
  };

  const saveStats = async () => {
    if (!playerName || !runs || !balls || !matchDate) {
      Alert.alert('Error', 'Please fill in required fields.');
      return;
    }
    const newInning: Inning = {
      date: matchDate.toISOString().split('T')[0],
      match: matchLabel || `Inning ${inningsList.length + 1}`,
      runs: parseInt(runs),
      balls: parseInt(balls),
      fours: parseInt(fours) || 0,
      sixes: parseInt(sixes) || 0,
      notOut,
      strikeRate: calculateStrikeRate(parseInt(runs), parseInt(balls))
    };
    const updatedList: Inning[] = [...inningsList, newInning].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    try {
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify({ playerName, innings: updatedList }));
      setInningsList(updatedList);
      setModalVisible(false);
      clearForm();
    } catch (error) {
      Alert.alert('Error', 'Failed to save inning');
    }
  };

  const deleteInning = async (index: number) => {
    const updatedList = inningsList.filter((_, i) => i !== index);
    try {
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify({ playerName, innings: updatedList }));
      setInningsList(updatedList);
    } catch (error) {
      Alert.alert('Error', 'Failed to delete inning');
    }
  };

  const loadStats = async () => {
    try {
      const fileContent = await FileSystem.readAsStringAsync(fileUri);
      const parsed = JSON.parse(fileContent);
      setPlayerName(parsed.playerName || '');
      setInningsList(parsed.innings || []);
    } catch (e) {
      console.log('No saved data or error reading file');
    }
  };

  const clearForm = () => {
    setMatchLabel('');
    setRuns('');
    setBalls('');
    setFours('');
    setSixes('');
    setNotOut(false);
    setMatchDate(new Date());
  };

  const { totalRuns, average, fifties, hundreds, strikeRate } = calculateSummaryStats();

  return (
    <View style={styles.container}>
      <View style={styles.header}><Text style={styles.appTitle}>Cricket Score Keeper</Text></View>

      <Text style={styles.title}>🏏 {playerName || 'Cricket Player'} Stats</Text>

      <View style={styles.summaryBox}>
        <Text style={styles.cardTitle}>Overall Stats</Text>
        <Text style={styles.summaryText}>No. of Innings: {inningsList.length}</Text>
        <Text style={styles.summaryText}>Total Runs: {totalRuns}</Text>
        <Text style={styles.summaryText}>Batting Average: {average}</Text>
        <Text style={styles.summaryText}>Strike Rate: {strikeRate}</Text>
        <Text style={styles.summaryText}>50s: {fifties} | 100s: {hundreds}</Text>
      </View>

      <TouchableOpacity style={styles.addButton} onPress={() => setModalVisible(true)}>
        <Text style={styles.addButtonText}>+ Add Inning</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Matches List</Text>
  
      <FlatList
        data={inningsList}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item, index }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.match} ({item.date}) {item.runs >= 100 ? '💯' : item.runs >= 50 ? '🏏' : ''}</Text>
            <Text style={styles.cardText}>Runs: {item.runs} ({item.balls} balls)</Text>
            <Text style={styles.cardText}>4s: {item.fours} | 6s: {item.sixes}</Text>
            <Text style={styles.cardText}>Strike Rate: {item.strikeRate}</Text>
            <Text style={styles.cardText}>{item.notOut ? '✅ Not Out' : '❌ Out'}</Text>
            <Button title="Delete" color="#dc3545" onPress={() => deleteInning(index)} />
          </View>
        )}
      />

      <Modal visible={modalVisible} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <ScrollView>
            <Text style={styles.modalTitle}>Add New Inning</Text>
            <TextInput style={styles.input} placeholder="Player Name" value={playerName} onChangeText={setPlayerName} />
            <TextInput style={styles.input} placeholder="Match Label" value={matchLabel} onChangeText={setMatchLabel} />
            <TouchableOpacity style={styles.toggleButton} onPress={() => setShowDatePicker(true)}>
              <Text style={styles.dateOutText}>{matchDate.toISOString().split('T')[0]}</Text>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={matchDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) setMatchDate(selectedDate);
                }}
              />
            )}
            <TextInput style={styles.input} placeholder="Runs" keyboardType="numeric" value={runs} onChangeText={setRuns} />
            <TextInput style={styles.input} placeholder="Balls Faced" keyboardType="numeric" value={balls} onChangeText={setBalls} />
            <TextInput style={styles.input} placeholder="Fours" keyboardType="numeric" value={fours} onChangeText={setFours} />
            <TextInput style={styles.input} placeholder="Sixes" keyboardType="numeric" value={sixes} onChangeText={setSixes} />
            <TouchableOpacity onPress={() => setNotOut(!notOut)} style={styles.toggleButton}>
              <Text style={styles.dateOutText}>{notOut ? '✅ Not Out' : '❌ Out'}</Text>
            </TouchableOpacity>
            <View style={styles.modalButtonRow}>
              <Button title="Cancel" onPress={() => { setModalVisible(false); clearForm(); }} />
              <Button title="Save" onPress={saveStats} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#353a48', padding: 16 },
  header: { paddingVertical: 16, alignItems: 'center' },
  appTitle: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  title: { fontSize: 20, fontWeight: 'bold', textAlign: 'center', color: '#fff', marginBottom: 10 },
  summaryBox: { backgroundColor: '#161622', padding: 16, borderRadius: 8, marginBottom: 10 },
  summaryText: { color: '#ccc', marginBottom: 10 },
  dateOutText: { color: '#ccc' },
  addButton: { backgroundColor: '#007bff', padding: 12, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  addButtonText: { color: '#fff', fontWeight: 'bold' },
  card: { backgroundColor: '#161622', padding: 12, marginBottom: 10, borderRadius: 8 },
  cardTitle: { fontWeight: 'bold', fontSize: 16, marginBottom: 4, color: '#fff', textAlign: 'center' },
  cardText: { color: '#ddd', marginBottom: 10 },
  modalContainer: { padding: 20, backgroundColor: '#1e1e1e', flexGrow: 1 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10, color: '#fff' },
  input: { borderWidth: 1, borderColor: '#444', borderRadius: 6, padding: 10, marginBottom: 10, backgroundColor: '#333', color: '#fff' },
  toggleButton: { padding: 5, backgroundColor: '#333', borderRadius: 6, alignItems: 'center', marginBottom: 10 },
  modalButtonRow: { flexDirection: 'row', justifyContent: 'space-between' }
});