import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Modal,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import StorageService from '../services/StorageService';

const HomeScreen = ({ navigation, route }) => {
  const [habits, setHabits] = useState([]);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(new Date().getDate());
  const [monthLogs, setMonthLogs] = useState({});
  const [notes, setNotes] = useState('');
  const [selectedHabit, setSelectedHabit] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [weeklyNotes, setWeeklyNotes] = useState({});
  const [selectedWeek, setSelectedWeek] = useState(null);

  useEffect(() => {
    loadMonthData();
    loadNotes();
  }, [currentYear, currentMonth]);

  // Handle navigation params from YearScreen
  useEffect(() => {
    if (route.params) {
      if (route.params.selectedYear) setCurrentYear(route.params.selectedYear);
      if (route.params.selectedMonth) setCurrentMonth(route.params.selectedMonth);
      if (route.params.selectedDay) setSelectedDate(route.params.selectedDay);
    }
  }, [route.params]);

  const loadMonthData = async () => {
    const habitsData = await StorageService.getHabits();
    setHabits(habitsData);
    
    const logs = await StorageService.getLogs();
    const monthLogsData = {};
    
    Object.keys(logs).forEach(dateKey => {
      if (dateKey.startsWith(`${currentYear}-${String(currentMonth).padStart(2, '0')}`)) {
        monthLogsData[dateKey] = logs[dateKey];
      }
    });
    
    setMonthLogs(monthLogsData);
  };

  const loadNotes = async () => {
    try {
      const savedNotes = await AsyncStorage.getItem('@habit_notes');
      if (savedNotes) {
        const parsed = JSON.parse(savedNotes);
        setWeeklyNotes(parsed);
        const weekKey = getWeekKey(currentYear, currentMonth);
        setNotes(parsed[weekKey] || '');
      }
    } catch (error) {
      console.error('Error loading notes:', error);
    }
  };

  const getWeekKey = (year, month) => {
    const weekNumber = Math.ceil(selectedDate / 7);
    return `${year}-${String(month).padStart(2, '0')}-W${weekNumber}`;
  };

  const saveNotes = async (text) => {
    try {
      setNotes(text);
      const weekKey = getWeekKey(currentYear, currentMonth);
      const updatedNotes = { ...weeklyNotes, [weekKey]: text };
      setWeeklyNotes(updatedNotes);
      await AsyncStorage.setItem('@habit_notes', JSON.stringify(updatedNotes));
    } catch (error) {
      console.error('Error saving notes:', error);
    }
  };

  const getLevelColor = (index) => {
    const colors = ['#FF6B6B', '#FECB6E', '#4ECB71', '#4ECDC4', '#45B7D1'];
    return colors[index] || '#ccc';
  };

  const getLevelShortText = (habit, index) => {
    if (index === undefined || index === null || index === -1) return '';
    const levels = ['1', '2', '3', '4', '5'];
    return levels[index] || '';
  };

  const handleCellPress = (habit, day) => {
    const dateKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const currentLogs = monthLogs[dateKey] || {};
    const currentLevel = currentLogs[habit.id] !== undefined ? currentLogs[habit.id] : -1;
    
    // Cycle through levels
    const nextLevel = (currentLevel + 1) % (habit.levels.length + 1) - 1;
    
    if (nextLevel === -1) {
      // Remove the log
      delete currentLogs[habit.id];
    } else {
      currentLogs[habit.id] = nextLevel;
    }
    
    const updatedMonthLogs = { ...monthLogs, [dateKey]: currentLogs };
    setMonthLogs(updatedMonthLogs);
    
    // Save to storage
    StorageService.saveLogs(updatedMonthLogs);
  };

  const handleHabitLongPress = (habit) => {
    setSelectedHabit(habit);
    setModalVisible(true);
  };

  const getDaysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  };

  const changeMonth = (increment) => {
    let newMonth = currentMonth + increment;
    let newYear = currentYear;
    
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
    setSelectedDate(1);
  };

  const navigateToToday = () => {
    const today = new Date();
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth() + 1);
    setSelectedDate(today.getDate());
  };

  const getHabitValueForDay = (habitId, day) => {
    const dateKey = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayLogs = monthLogs[dateKey] || {};
    return dayLogs[habitId] !== undefined ? dayLogs[habitId] : -1;
  };

  const renderHabitRow = (habit) => {
    const daysInMonth = getDaysInMonth(currentMonth, currentYear);
    const levels = [];
    
    for (let day = 1; day <= daysInMonth; day++) {
      const value = getHabitValueForDay(habit.id, day);
      const isToday = day === new Date().getDate() && 
                     currentMonth === new Date().getMonth() + 1 && 
                     currentYear === new Date().getFullYear();
      
      levels.push(
        <TouchableOpacity
          key={`${habit.id}-${day}`}
          style={[
            styles.cell,
            isToday && styles.todayCell,
            value >= 0 && { backgroundColor: getLevelColor(value) },
          ]}
          onPress={() => handleCellPress(habit, day)}
          activeOpacity={0.7}
        >
          <Text style={[
            styles.cellText,
            value >= 0 && styles.cellTextWithColor,
          ]}>
            {value >= 0 ? getLevelShortText(habit, value) : ''}
          </Text>
        </TouchableOpacity>
      );
    }
    
    return (
      <View key={habit.id} style={styles.habitRow}>
        <TouchableOpacity
          style={styles.habitLabel}
          onPress={() => handleHabitLongPress(habit)}
          onLongPress={() => handleHabitLongPress(habit)}
        >
          <Text style={styles.habitIcon}>{habit.icon}</Text>
          <Text style={styles.habitName}>{habit.name}</Text>
        </TouchableOpacity>
        <View style={styles.habitCells}>
          {levels}
        </View>
      </View>
    );
  };

  const renderLegend = () => {
    if (habits.length === 0) return null;
    
    return (
      <View style={styles.legendContainer}>
        <Text style={styles.legendTitle}>Color Legend</Text>
        <View style={styles.legendItems}>
          {habits[0].levels.map((level, index) => (
            <View key={`legend-${index}`} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: getLevelColor(index) }]} />
              <Text style={styles.legendText}>{level}</Text>
            </View>
          ))}
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#f0f0f0' }]} />
            <Text style={styles.legendText}>No Data</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderNotes = () => {
    return (
      <View style={styles.notesContainer}>
        <Text style={styles.notesTitle}>📝 Notes</Text>
        <TextInput
          style={styles.notesInput}
          multiline
          placeholder="Add your weekly notes, goals, or reminders here..."
          value={notes}
          onChangeText={saveNotes}
          numberOfLines={4}
        />
        <View style={styles.notesActions}>
          <Text style={styles.notesInfo}>
            Week {Math.ceil(selectedDate / 7)} - {currentMonth}/{currentYear}
          </Text>
          <TouchableOpacity 
            style={styles.notesClear}
            onPress={() => saveNotes('')}
          >
            <Text style={styles.notesClearText}>Clear</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderMonthHeader = () => {
    const daysInMonth = getDaysInMonth(currentMonth, currentYear);
    const headerDays = [];
    
    for (let day = 1; day <= daysInMonth; day++) {
      const isToday = day === new Date().getDate() && 
                     currentMonth === new Date().getMonth() + 1 && 
                     currentYear === new Date().getFullYear();
      const isSelected = day === selectedDate;
      
      headerDays.push(
        <TouchableOpacity
          key={`header-${day}`}
          style={[
            styles.headerCell,
            isToday && styles.headerToday,
            isSelected && styles.headerSelected,
          ]}
          onPress={() => setSelectedDate(day)}
        >
          <Text style={[
            styles.headerDayText,
            isToday && styles.headerTodayText,
            isSelected && styles.headerSelectedText,
          ]}>
            {day}
          </Text>
        </TouchableOpacity>
      );
    }
    
    return (
      <View style={styles.headerRow}>
        <View style={styles.headerLabel}>
          <Text style={styles.headerLabelText}>Habits</Text>
        </View>
        <View style={styles.headerCells}>
          {headerDays}
        </View>
      </View>
    );
  };

  const renderModal = () => {
    if (!selectedHabit) return null;
    
    const daysInMonth = getDaysInMonth(currentMonth, currentYear);
    
    return (
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedHabit.icon} {selectedHabit.name}
              </Text>
              <TouchableOpacity 
                onPress={() => setModalVisible(false)}
                style={styles.modalClose}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView>
              <Text style={styles.modalSubtitle}>Monthly Overview</Text>
              <View style={styles.modalGrid}>
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const value = getHabitValueForDay(selectedHabit.id, day);
                  return (
                    <View key={`modal-${day}`} style={styles.modalCell}>
                      <Text style={styles.modalDayText}>{day}</Text>
                      <View style={[
                        styles.modalLevelDot,
                        value >= 0 && { backgroundColor: getLevelColor(value) },
                        value < 0 && { backgroundColor: '#f0f0f0' }
                      ]} />
                    </View>
                  );
                })}
              </View>
              
              <View style={styles.modalStats}>
                <Text style={styles.modalStatsTitle}>Statistics</Text>
                {(() => {
                  const values = [];
                  for (let day = 1; day <= daysInMonth; day++) {
                    const val = getHabitValueForDay(selectedHabit.id, day);
                    if (val >= 0) values.push(val);
                  }
                  
                  if (values.length === 0) {
                    return <Text style={styles.modalStatsText}>No data for this month</Text>;
                  }
                  
                  const avg = values.reduce((a, b) => a + b, 0) / values.length;
                  const max = Math.max(...values);
                  const min = Math.min(...values);
                  const total = values.length;
                  
                  return (
                    <View>
                      <Text style={styles.modalStatsText}>Total Days: {total}</Text>
                      <Text style={styles.modalStatsText}>Average: {avg.toFixed(1)}</Text>
                      <Text style={styles.modalStatsText}>Highest: {selectedHabit.levels[max]}</Text>
                      <Text style={styles.modalStatsText}>Lowest: {selectedHabit.levels[min]}</Text>
                    </View>
                  );
                })()}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📊 Habit Tracker</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity 
            style={styles.yearButton}
            onPress={() => navigation.navigate('Year', { year: currentYear })}
          >
            <Text style={styles.yearButtonText}>📅 {currentYear}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.monthSelector}>
        <TouchableOpacity onPress={() => changeMonth(-1)}>
          <Text style={styles.monthNav}>◀</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={navigateToToday}>
          <Text style={styles.monthText}>
            {new Date(currentYear, currentMonth - 1).toLocaleString('default', { month: 'long' })} {currentMonth} {currentYear}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => changeMonth(1)}>
          <Text style={styles.monthNav}>▶</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal={false} style={styles.scrollView}>
        {renderLegend()}
        
        <View style={styles.gridContainer}>
          <View style={styles.grid}>
            {renderMonthHeader()}
            {habits.map(habit => renderHabitRow(habit))}
          </View>
        </View>

        {renderNotes()}
        
        <View style={styles.quickActions}>
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => {
              // Reset all habits for today
              const today = new Date();
              const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
              const updatedLogs = { ...monthLogs, [dateKey]: {} };
              setMonthLogs(updatedLogs);
              StorageService.saveLogs(updatedLogs);
              Alert.alert('Reset', 'Today\'s data has been reset');
            }}
          >
            <Text style={styles.quickActionText}>Reset Today</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => {
              // Show summary for current month
              let totalLogs = 0;
              let totalDays = 0;
              const daysInMonth = getDaysInMonth(currentMonth, currentYear);
              
              habits.forEach(habit => {
                for (let day = 1; day <= daysInMonth; day++) {
                  const val = getHabitValueForDay(habit.id, day);
                  if (val >= 0) {
                    totalLogs++;
                    totalDays++;
                  }
                }
              });
              
              Alert.alert(
                'Monthly Summary',
                `Total Habit Logs: ${totalLogs}\nActive Days: ${totalDays}\nHabits Tracked: ${habits.length}`,
                [{ text: 'OK' }]
              );
            }}
          >
            <Text style={styles.quickActionText}>Summary</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {renderModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  yearButton: {
    backgroundColor: '#1976d2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  yearButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  monthNav: {
    fontSize: 20,
    paddingHorizontal: 15,
    paddingVertical: 5,
  },
  monthText: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  legendContainer: {
    backgroundColor: '#fff',
    margin: 10,
    padding: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  legendTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
    color: '#666',
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 3,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 4,
  },
  legendText: {
    fontSize: 10,
    color: '#666',
  },
  gridContainer: {
    backgroundColor: '#fff',
    margin: 10,
    padding: 5,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  grid: {
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingBottom: 5,
    marginBottom: 5,
  },
  headerLabel: {
    width: 70,
    justifyContent: 'center',
    paddingLeft: 5,
  },
  headerLabelText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#666',
  },
  headerCells: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  headerCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 2,
  },
  headerDayText: {
    fontSize: 10,
    color: '#666',
  },
  headerToday: {
    backgroundColor: '#e3f2fd',
    borderRadius: 12,
  },
  headerTodayText: {
    color: '#1976d2',
    fontWeight: 'bold',
  },
  headerSelected: {
    backgroundColor: '#1976d2',
    borderRadius: 12,
  },
  headerSelectedText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  habitRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    minHeight: 40,
  },
  habitLabel: {
    width: 70,
    justifyContent: 'center',
    paddingLeft: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  habitIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  habitName: {
    fontSize: 10,
    color: '#333',
    fontWeight: '500',
  },
  habitCells: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: '#f0f0f0',
    backgroundColor: '#fafafa',
  },
  todayCell: {
    borderColor: '#1976d2',
    borderWidth: 2,
  },
  cellText: {
    fontSize: 10,
    color: '#999',
  },
  cellTextWithColor: {
    color: '#fff',
    fontWeight: 'bold',
  },
  notesContainer: {
    backgroundColor: '#fff',
    margin: 10,
    padding: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  notesInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  notesActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  notesInfo: {
    fontSize: 12,
    color: '#999',
  },
  notesClear: {
    padding: 5,
  },
  notesClearText: {
    fontSize: 12,
    color: '#FF6B6B',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 10,
    marginBottom: 20,
  },
  quickActionButton: {
    backgroundColor: '#1976d2',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  quickActionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingBottom: 10,
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalClose: {
    padding: 5,
  },
  modalCloseText: {
    fontSize: 20,
    color: '#666',
  },
  modalSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    color: '#666',
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 15,
  },
  modalCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 2,
  },
  modalDayText: {
    fontSize: 8,
    color: '#999',
    marginBottom: 2,
  },
  modalLevelDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  modalStats: {
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    paddingTop: 10,
  },
  modalStatsTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
    color: '#333',
  },
  modalStatsText: {
    fontSize: 13,
    color: '#666',
    marginBottom: 3,
  },
});