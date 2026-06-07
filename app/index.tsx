// App.tsx
import DateTimePicker from '@react-native-community/datetimepicker';
import { createStackNavigator } from '@react-navigation/stack';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  FlatList,
  Image,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const fileUri = FileSystem.documentDirectory + 'cricketData.json';
const formatsList = ['T20', 'ODI', 'Test', 'TapeBall'];

type Inning = {
  match: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  notOut: boolean;
  date: string;
  strikeRate: string;
  format: string;
  team: string;
};
type UserData = {
  profilePictureUri?: string;
  teams: string[];
  innings: Inning[];
};

const Stack = createStackNavigator<{
  Home: undefined;
  Matches: { user: string };
}>();

export default function App() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#1e2538' },
        headerTintColor: '#fff',
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'Cricket Stats' }} />
      <Stack.Screen name="Matches" component={MatchesScreen} options={{ title: 'Matches' }} />
    </Stack.Navigator>
  );
}

function MatchesScreen({ route }: any) {
  const { user } = route.params;
  const [data, setData] = useState<Record<string, UserData>>({});
  const [filterFormat, setFilterFormat] = useState('All');
  const [filterTeam, setFilterTeam] = useState('All');

  useEffect(() => { load(); }, []);
  async function load() {
    try {
      const file = await FileSystem.readAsStringAsync(fileUri);
      setData(JSON.parse(file));
    } catch {}
  }

  const innings = data[user]?.innings || [];
  const teams = data[user]?.teams || [];
  const formats = ['All', ...formatsList];
  const teamsFilter = ['All', ...teams];
  const list = innings.filter(
    i => (filterFormat === 'All' || i.format === filterFormat)
       && (filterTeam === 'All' || i.team === filterTeam)
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.scrollViewContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
          {formats.map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.filterTab, filterFormat === f && styles.filterTabActive]}
              onPress={() => setFilterFormat(f)}
            >
              <Text style={[styles.tabText, filterFormat === f && styles.tabTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      <View style={styles.scrollViewContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
          {teamsFilter.map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.filterTab, filterTeam === t && styles.filterTabActive]}
              onPress={() => setFilterTeam(t)}
            >
              <Text style={[styles.tabText, filterTeam === t && styles.tabTextActive]}>{t}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={list}
        keyExtractor={(_, i) => i.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.match}</Text>
            <Text style={styles.cardText}>
              {item.date} | {item.format} | {item.team}
            </Text>
            <Text style={styles.cardText}>
              Runs: {item.runs} ({item.balls} balls), 4s:{item.fours} 6s:{item.sixes}
            </Text>
            <Text style={styles.cardText}>
              SR: {item.strikeRate} — {item.notOut ? 'Not Out' : 'Out'}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

function HomeScreen({ navigation }: any) {
  const [data, setData] = useState<Record<string, UserData>>({});
  const [selectedUser, setSelectedUser] = useState('');
  const [modalAddUser, setModalAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [modalManageTeams, setModalManageTeams] = useState(false);
  const [newTeam, setNewTeam] = useState('');
  const [modalInning, setModalInning] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // inning fields
  const [matchLabel, setMatchLabel] = useState('');
  const [runs, setRuns] = useState('');
  const [balls, setBalls] = useState('');
  const [fours, setFours] = useState('');
  const [sixes, setSixes] = useState('');
  const [notOut, setNotOut] = useState(false);
  const [matchDate, setMatchDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [format, setFormat] = useState(formatsList[0]);
  const [team, setTeam] = useState('');

  // load / init
  useEffect(() => { loadData(); }, []);
  useEffect(() => {
    if (!selectedUser && Object.keys(data).length) {
      setSelectedUser(Object.keys(data)[0]);
    }
  }, [data]);

  async function loadData() {
    try {
      const file = await FileSystem.readAsStringAsync(fileUri);
      setData(JSON.parse(file));
    } catch {}
  }
  async function saveData(newData: Record<string, UserData>) {
    try {
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(newData));
      setData(newData);
    } catch {
      Alert.alert('Error', 'Save failed');
    }
  }

  // pick avatar
  async function pickImage() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      return Alert.alert('Permission required', 'Camera roll access needed');
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled && result.assets.length) {
      setProfileImage(result.assets[0].uri);
    }
  }

  // user + team + inning handlers
  function addUser() {
    if (!newUserName.trim()) return Alert.alert('Error', 'Enter username');
    if (data[newUserName]) return Alert.alert('Error', 'User exists');
    const newData = {
      ...data,
      [newUserName]: { profilePictureUri: profileImage || undefined, teams: [], innings: [] },
    };
    saveData(newData);
    setSelectedUser(newUserName);
    setNewUserName('');
    setProfileImage(null);
    setModalAddUser(false);
  }

  function addTeam() {
    if (!newTeam.trim()) return;
    const u = data[selectedUser]!;
    if (!u.teams.includes(newTeam)) {
      saveData({ ...data, [selectedUser]: { ...u, teams: [...u.teams, newTeam] } });
    }
    setNewTeam('');
  }

  function calculateSR(r: number, b: number) {
    return b ? ((r / b) * 100).toFixed(2) : '0.00';
  }

  function openInningEditor(idx: number | null = null) {
    setEditingIndex(idx);
    if (idx !== null) {
      const i = data[selectedUser]!.innings[idx];
      setMatchLabel(i.match);
      setRuns(i.runs.toString());
      setBalls(i.balls.toString());
      setFours(i.fours.toString());
      setSixes(i.sixes.toString());
      setNotOut(i.notOut);
      setMatchDate(new Date(i.date));
      setFormat(i.format);
      setTeam(i.team);
    } else {
      setMatchLabel('');
      setRuns('');
      setBalls('');
      setFours('');
      setSixes('');
      setNotOut(false);
      setMatchDate(new Date());
      setFormat(formatsList[0]);
      setTeam(data[selectedUser]?.teams[0] || '');
    }
    setModalInning(true);
  }

  function saveInning() {
    if (![runs, balls, format, team].every(Boolean)) {
      return Alert.alert('Error', 'Fill all required fields');
    }
    const u = data[selectedUser]!;
    const newInning: Inning = {
      match: matchLabel || `Inning ${u.innings.length + 1}`,
      runs: +runs,
      balls: +balls,
      fours: +fours || 0,
      sixes: +sixes || 0,
      notOut,
      date: matchDate.toISOString().split('T')[0],
      strikeRate: calculateSR(+runs, +balls),
      format,
      team,
    };
    const list = [...u.innings];
    if (editingIndex !== null) list[editingIndex] = newInning;
    else list.push(newInning);
    list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    saveData({ ...data, [selectedUser]: { ...u, innings: list } });
    setModalInning(false);
  }

  function deleteInning(idx: number) {
    const u = data[selectedUser]!;
    saveData({
      ...data,
      [selectedUser]: {
        ...u,
        innings: u.innings.filter((_, i) => i !== idx),
      },
    });
  }

  // compute overview
  const udata = data[selectedUser] || { teams: [], innings: [] };
  const innings = udata.innings;
  const totalRuns = innings.reduce((s, i) => s + i.runs, 0);
  const totalBalls = innings.reduce((s, i) => s + i.balls, 0);
  const notOuts = innings.filter(i => i.notOut).length;
  const ducks = innings.filter(i => i.runs === 0).length;
  const highest = innings.reduce((m, i) => Math.max(m, i.runs), 0);
  const dismissals = innings.length - notOuts;
  const avg = dismissals ? (totalRuns / dismissals).toFixed(2) : totalRuns.toString();
  const srOverall = totalBalls ? ((totalRuns / totalBalls) * 100).toFixed(2) : '0.00';
  const totalFours = innings.reduce((s, i) => s + i.fours, 0);
  const totalSixes = innings.reduce((s, i) => s + i.sixes, 0);

  return (
    <SafeAreaView style={styles.container}>
      {/* user tabs */}
      <View style={styles.scrollViewContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.userTabs}>
          {Object.keys(data).map(u => (
            <TouchableOpacity
              key={u}
              style={[styles.tab, selectedUser === u && styles.tabActive]}
              onPress={() => setSelectedUser(u)}
            >
              <Text style={[styles.tabText, selectedUser === u && styles.tabTextActive]}>{u}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.tabAdd} onPress={() => setModalAddUser(true)}>
            <Text style={styles.tabAddText}>Add Cricketer</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* overview */}
      <View style={styles.summaryBox}>
        <Text style={styles.cardTitle}>Overview</Text>
        <View style={styles.statsRow}>
          <Text style={styles.statLabel}>Innings</Text><Text style={styles.statValue}>{innings.length}</Text>
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statLabel}>Runs</Text><Text style={styles.statValue}>{totalRuns}</Text>
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statLabel}>Avg</Text><Text style={styles.statValue}>{avg}</Text>
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statLabel}>SR</Text><Text style={styles.statValue}>{srOverall}</Text>
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statLabel}>4s</Text><Text style={styles.statValue}>{totalFours}</Text>
          <Text style={styles.statLabel}>6s</Text><Text style={styles.statValue}>{totalSixes}</Text>
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statLabel}>Not Out</Text><Text style={styles.statValue}>{notOuts}</Text>
          <Text style={styles.statLabel}>Ducks</Text><Text style={styles.statValue}>{ducks}</Text>
        </View>
        <View style={styles.statsRow}>
          <Text style={styles.statLabel}>Highest</Text><Text style={styles.statValue}>{highest}</Text>
        </View>
      </View>

      {/* profile & manage teams */}
      <View style={styles.profileArea}>
        {udata.profilePictureUri
          ? <Image source={{ uri: udata.profilePictureUri }} style={styles.avatar} />
          : <View style={styles.avatarPlaceholder}><Text style={styles.avatarPlaceholderText}>{selectedUser?.[0] || '?'}</Text></View>
        }
        <TouchableOpacity onPress={() => setModalManageTeams(true)} style={styles.manageTeamsButton}>
          <Text style={styles.manageTeamsText}>Manage Teams</Text>
        </TouchableOpacity>
      </View>

      {/* actions */}
      <TouchableOpacity style={styles.primaryButton} onPress={() => openInningEditor(null)}>
        <Text style={styles.primaryButtonText}>+ Add Inning</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.navigate('Matches', { user: selectedUser })}>
        <Text style={styles.secondaryButtonText}>View Matches</Text>
      </TouchableOpacity>

      {/* --- Add User Modal --- */}
      <Modal visible={modalAddUser} animationType="slide">
        <SafeAreaView style={styles.modal}>
          <Text style={styles.modalTitle}>Add New User</Text>
          <TextInput
            style={styles.input}
            placeholder="Username"
            placeholderTextColor="#888"
            value={newUserName}
            onChangeText={setNewUserName}
          />
          <TouchableOpacity onPress={pickImage} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Pick Avatar</Text>
          </TouchableOpacity>
          {!!profileImage && <Image source={{ uri: profileImage }} style={styles.avatarLarge} />}
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => {
                setModalAddUser(false);
                setNewUserName('');
                setProfileImage(null);
              }}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryButton} onPress={addUser}>
              <Text style={styles.primaryButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* --- Manage Teams Modal --- */}
      <Modal visible={modalManageTeams} animationType="slide">
        <SafeAreaView style={styles.modal}>
          <Text style={styles.modalTitle}>Manage Teams</Text>
          <TextInput
            style={styles.input}
            placeholder="New Team"
            placeholderTextColor="#888"
            value={newTeam}
            onChangeText={setNewTeam}
          />
          <TouchableOpacity style={styles.primaryButton} onPress={addTeam}>
            <Text style={styles.primaryButtonText}>Add Team</Text>
          </TouchableOpacity>
          <ScrollView style={styles.teamsList}>
            {udata.teams.map(t => (
              <View key={t} style={styles.teamRow}>
                <Text style={styles.teamText}>{t}</Text>
              </View>
            ))}
          </ScrollView>
          <Button title="Done" onPress={() => setModalManageTeams(false)} />
        </SafeAreaView>
      </Modal>

      {/* --- Add/Edit Inning Modal --- */}
      <Modal visible={modalInning} animationType="slide">
        <SafeAreaView style={styles.modal}>
          <Text style={styles.modalTitle}>{editingIndex != null ? 'Edit Inning' : 'Add Inning'}</Text>
          <ScrollView>
            <TextInput
              style={styles.input}
              placeholder="Match Label"
              placeholderTextColor="#888"
              value={matchLabel}
              onChangeText={setMatchLabel}
            />
            <TextInput
              style={styles.input}
              placeholder="Runs"
              placeholderTextColor="#888"
              keyboardType="numeric"
              value={runs}
              onChangeText={setRuns}
            />
            <TextInput
              style={styles.input}
              placeholder="Balls"
              placeholderTextColor="#888"
              keyboardType="numeric"
              value={balls}
              onChangeText={setBalls}
            />
            <TextInput
              style={styles.input}
              placeholder="4s"
              placeholderTextColor="#888"
              keyboardType="numeric"
              value={fours}
              onChangeText={setFours}
            />
            <TextInput
              style={styles.input}
              placeholder="6s"
              placeholderTextColor="#888"
              keyboardType="numeric"
              value={sixes}
              onChangeText={setSixes}
            />

            {/* Not Out toggle */}
            <View style={styles.row}>
              <Text style={styles.switchLabel}>Not Out</Text>
              <TouchableOpacity
                onPress={() => setNotOut(v => !v)}
                style={[styles.switch, notOut && styles.switchOn]}
              >
                <View style={styles.switchThumb} />
              </TouchableOpacity>
            </View>

            {/* Date picker */}
            <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>
                {matchDate.toISOString().split('T')[0]}
              </Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={matchDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_, d) => {
                  setShowDatePicker(false);
                  if (d) setMatchDate(d);
                }}
              />
            )}

            {/* format & team tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
              {formatsList.map(f => (
                <TouchableOpacity
                  key={f}
                  style={[styles.filterTab, format === f && styles.filterTabActive]}
                  onPress={() => setFormat(f)}
                >
                  <Text style={[styles.tabText, format === f && styles.tabTextActive]}>{f}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabs}>
              {udata.teams.map(t => (
                <TouchableOpacity
                  key={t}
                  style={[styles.filterTab, team === t && styles.filterTabActive]}
                  onPress={() => setTeam(t)}
                >
                  <Text style={[styles.tabText, team === t && styles.tabTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setModalInning(false)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryButton} onPress={saveInning}>
                <Text style={styles.primaryButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
  
}  

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2f3242'},
  // HomeScreen user tabs
  scrollViewContainer: { flex: 1, maxHeight: 50, },
  userTabs: { paddingVertical: 8, backgroundColor: '#1e2538' },
  tab: { marginHorizontal: 6, paddingHorizontal: 14, borderRadius: 20, backgroundColor: '#3a3f59', justifyContent: 'center' },
  tabActive: { backgroundColor: '#4e8cff' },
  tabText: { color: '#ccc', fontSize: 14 },
  tabTextActive: { color: '#fff', fontWeight: '600' },
  tabAdd: { marginHorizontal: 6, paddingVertical: 8, paddingHorizontal: 10 },
  tabAddText: { color: '#4e8cff', fontSize: 14, fontWeight: '600' },

  // overview
  summaryBox: { backgroundColor: '#3a3f59', margin: 16, borderRadius: 12, padding: 16, elevation: 4 },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  statLabel: { color: '#bbb', fontSize: 14 },
  statValue: { color: '#fff', fontSize: 14, fontWeight: '600' },

  // profile + teams
  profileArea: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  avatar: { width: 60, height: 60, borderRadius: 30 },
  avatarPlaceholder: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#3a3f59',
    alignItems: 'center', justifyContent: 'center'
  },
  avatarPlaceholderText: { color: '#bbb', fontSize: 24 },
  manageTeamsButton: { marginLeft: 16 },
  manageTeamsText: { color: '#4e8cff' },

  // actions
  primaryButton: {
    backgroundColor: '#4e8cff',
    margin: 16,
    padding: 12,
    borderRadius: 8,
  },
  primaryButtonText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
  secondaryButton: {
    borderColor: '#4e8cff',
    borderWidth: 1,
    margin: 16,
    padding: 12,
    borderRadius: 8,
  },
  secondaryButtonText: { color: '#4e8cff', textAlign: 'center' },

  // modals & inputs
  modal: { flex: 1, backgroundColor: '#1e2538', padding: 16 },
  modalTitle: { color: '#fff', fontSize: 20, marginVertical: 16, textAlign: 'center' },
  input: {
    backgroundColor: '#2f3242', color: '#fff',
    borderRadius: 8, padding: 10, marginBottom: 12, marginHorizontal: 16
  },
  modalButtons: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 16 },
  avatarLarge: { width: 100, height: 100, borderRadius: 50, alignSelf: 'center', margin: 12 },

  // switch
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  switchLabel: { color: '#fff', fontSize: 16 },
  switch: {
    width: 40, height: 20, borderRadius: 10,
    backgroundColor: '#555', marginLeft: 8, justifyContent: 'center',
  },
  switchOn: { backgroundColor: '#4e8cff' },
  switchThumb: { width: 18, height: 18, backgroundColor: '#fff', borderRadius: 9, marginLeft: 2 },

  // teams list
  teamsList: { maxHeight: 200, marginVertical: 8 },
  teamRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, paddingHorizontal: 12,
    borderBottomWidth: 1, borderBottomColor: '#555',
  },
  teamText: { color: '#fff', fontSize: 16 },

  // filter tabs (MatchesScreen & Inning modal)
  filterTabs: { paddingVertical: 8, backgroundColor: '#1e2538' },
  filterTab: {
    marginHorizontal: 6, paddingVertical: 6, paddingHorizontal: 12,
    borderRadius: 20, backgroundColor: '#3a3f59', justifyContent: 'center'
  },
  filterTabActive: { backgroundColor: '#4e8cff' },

  // match cards (MatchesScreen)
  card: {
    backgroundColor: '#3a3f59',
    margin: 12,
    padding: 12,
    borderRadius: 8,
    elevation: 2,
  },
  cardText: { color: '#ddd', fontSize: 14, marginBottom: 4 },
});
