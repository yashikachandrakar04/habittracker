import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import StorageService from '../services/StorageService';

const HabitDetailScreen = ({ route, navigation }) => {
  const { habit, year, month, day } = route.params;
  const [selectedLevel, setSelectedLevel] = useState(-1);
  const [currentLog, setCurrentLog] = useState(null);

  useEffect(() => {
    loadCurrentLog();
  }, []);

  const loadCurrentLog = async () => {
    const logs = await StorageService.getLogs();
    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (logs[dateKey] && logs[dateKey][habit.id] !== undefined) {
      setSelectedLevel(logs[dateKey][habit.id]);
      setCurrentLog(logs[dateKey][habit.id]);
    }
  };

  const getLevelColor = (index) => {
    const colors = ['#FF6B6B', '#FECB6E', '#4ECB71', '#4ECDC4', '#45B7D1'];
    return colors[index] || '#ccc';
  };

  const handleLevelSelect = async (index) => {
    try {
      await StorageService.saveHabitLog(year, month, day, habit.id, index);
      setSelectedLevel(index);
      setCurrentLog(index);
      Alert.alert('Success', `${habit.name} updated to ${habit.levels[index]}`);
    } catch (error) {
      Alert.alert('Error', 'Failed to save habit log');
    }
  };

  const getDateString = () => {
    return `${day} ${new Date(year, month - 1).toLocaleString('default', { month: 'long' })} ${year}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.habitIcon}>{habit.icon}</Text>
        <Text style={styles.habitName}>{habit.name}</Text>
        <Text style={styles.dateText}>{getDateString()}</Text>
      </View>

      <View style={styles.levelsContainer}>
        <Text style={styles.levelsTitle}>Select Level</Text>
        {habit.levels.map((levelText, index) => (
          <TouchableOpacity
            key={`${habit.id}-${index}`}
            style={[
              styles.levelItem,
              { backgroundColor: getLevelColor(index) },
              selectedLevel === index && styles.selectedLevelItem,
            ]}
            onPress={() => handleLevelSelect(index)}
          >
            <Text style={[
              styles.levelText,
              selectedLevel === index && styles.selectedLevelText,
            ]}>
              {levelText}
            </Text>
            {selectedLevel === index && (
              <Text style={styles.checkmark}>✓</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {currentLog !== null && currentLog !== undefined && (
        <View style={styles.currentLogContainer}>
          <Text style={styles.currentLogText}>
            Current: {habit.levels[currentLog]}
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backButtonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  habitIcon: {
    fontSize: 50,
    marginBottom: 10,
  },
  habitName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  dateText: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  levelsContainer: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  levelsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
    color: '#333',
  },
  levelItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    opacity: 0.8,
  },
  selectedLevelItem: {
    opacity: 1,
    borderWidth: 3,
    borderColor: '#333',
  },
  levelText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  selectedLevelText: {
    fontWeight: 'bold',
  },
  checkmark: {
    fontSize: 20,
    color: '#fff',
  },
  currentLogContainer: {
    backgroundColor: '#e3f2fd',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
    marginBottom: 20,
  },
  currentLogText: {
    fontSize: 16,
    color: '#1976d2',
    fontWeight: '500',
  },
  backButton: {
    backgroundColor: '#1976d2',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default HabitDetailScreen;