import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  HABITS: '@habit_tracker_habits',
  LOGS: '@habit_tracker_logs',
};

class StorageService {
  static async getHabits() {
    try {
      const habits = await AsyncStorage.getItem(STORAGE_KEYS.HABITS);
      return habits ? JSON.parse(habits) : this.getDefaultHabits();
    } catch (error) {
      console.error('Error getting habits:', error);
      return this.getDefaultHabits();
    }
  }

  static async saveHabits(habits) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.HABITS, JSON.stringify(habits));
    } catch (error) {
      console.error('Error saving habits:', error);
    }
  }

  static async getLogs() {
    try {
      const logs = await AsyncStorage.getItem(STORAGE_KEYS.LOGS);
      return logs ? JSON.parse(logs) : {};
    } catch (error) {
      console.error('Error getting logs:', error);
      return {};
    }
  }

  static async saveLogs(logs) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
    } catch (error) {
      console.error('Error saving logs:', error);
    }
  }

  static getDefaultHabits() {
    return [
      { id: 'sleep', name: 'Sleep', icon: '🌙', levels: ['5hr', '6hr', '7hr', '8hr', '>8hr'] },
      { id: 'food', name: 'Food', icon: '🍽️', levels: ['Poor', 'Fair', 'Good', 'Great', 'Excellent'] },
      { id: 'mood', name: 'Mood', icon: '😊', levels: ['Terrible', 'Bad', 'Neutral', 'Good', 'Great'] },
      { id: 'exercise', name: 'Exercise', icon: '💪', levels: ['None', 'Light', 'Moderate', 'Heavy', 'Intense'] },
      { id: 'study', name: 'Study', icon: '📚', levels: ['0hr', '1hr', '2hr', '3hr', '>3hr'] },
      { id: 'book', name: 'Book Reading', icon: '📖', levels: ['0min', '15min', '30min', '45min', '>1hr'] },
    ];
  }

  static async saveHabitLog(year, month, day, habitId, levelIndex) {
    try {
      const logs = await this.getLogs();
      const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      
      if (!logs[dateKey]) {
        logs[dateKey] = {};
      }
      
      logs[dateKey][habitId] = levelIndex;
      await this.saveLogs(logs);
    } catch (error) {
      console.error('Error saving habit log:', error);
    }
  }

  static async getHabitLogsForYear(year) {
    try {
      const logs = await this.getLogs();
      const yearLogs = {};
      
      Object.keys(logs).forEach(dateKey => {
        if (dateKey.startsWith(year)) {
          yearLogs[dateKey] = logs[dateKey];
        }
      });
      
      return yearLogs;
    } catch (error) {
      console.error('Error getting year logs:', error);
      return {};
    }
  }
}

export default StorageService;