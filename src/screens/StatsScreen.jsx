import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import StorageService from '../services/StorageService';

const StatsScreen = () => {
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState({});
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [yearStats, setYearStats] = useState({});

  useEffect(() => {
    loadStats();
  }, [selectedYear]);

  const loadStats = async () => {
    const habitsData = await StorageService.getHabits();
    setHabits(habitsData);
    
    const allLogs = await StorageService.getLogs();
    setLogs(allLogs);
    
    // Calculate stats for selected year
    const yearLogs = {};
    Object.keys(allLogs).forEach(dateKey => {
      if (dateKey.startsWith(selectedYear)) {
        yearLogs[dateKey] = allLogs[dateKey];
      }
    });
    
    const stats = {};
    habitsData.forEach(habit => {
      const habitLogs = [];
      Object.keys(yearLogs).forEach(dateKey => {
        if (yearLogs[dateKey][habit.id] !== undefined) {
          habitLogs.push(yearLogs[dateKey][habit.id]);
        }
      });
      
      if (habitLogs.length > 0) {
        const sum = habitLogs.reduce((a, b) => a + b, 0);
        const avg = sum / habitLogs.length;
        const max = Math.max(...habitLogs);
        const min = Math.min(...habitLogs);
        const mostCommon = getMostCommon(habitLogs);
        
        stats[habit.id] = {
          total: habitLogs.length,
          avg: avg,
          max: max,
          min: min,
          mostCommon: mostCommon,
        };
      }
    });
    
    setYearStats(stats);
  };

  const getMostCommon = (array) => {
    const counts = {};
    array.forEach(num => {
      counts[num] = (counts[num] || 0) + 1;
    });
    let maxCount = 0;
    let mostCommon = null;
    Object.keys(counts).forEach(key => {
      if (counts[key] > maxCount) {
        maxCount = counts[key];
        mostCommon = key;
      }
    });
    return mostCommon;
  };

  const getLevelColor = (index) => {
    const colors = ['#FF6B6B', '#FECB6E', '#4ECB71', '#4ECDC4', '#45B7D1'];
    return colors[index] || '#ccc';
  };

  const getLevelText = (habit, index) => {
    if (index === null || index === undefined) return 'N/A';
    return habit.levels[index] || 'N/A';
  };

  const changeYear = (increment) => {
    setSelectedYear(prev => prev + increment);
  };

  const renderHabitStat = (habit) => {
    const stat = yearStats[habit.id];
    if (!stat) {
      return (
        <View key={habit.id} style={styles.habitStatItem}>
          <Text style={styles.habitStatIcon}>{habit.icon}</Text>
          <Text style={styles.habitStatName}>{habit.name}</Text>
          <Text style={styles.noDataText}>No data for this year</Text>
        </View>
      );
    }

    return (
      <View key={habit.id} style={styles.habitStatItem}>
        <Text style={styles.habitStatIcon}>{habit.icon}</Text>
        <View style={styles.habitStatInfo}>
          <Text style={styles.habitStatName}>{habit.name}</Text>
          <View style={styles.statRow}>
            <Text style={styles.statText}>Total: {stat.total} days</Text>
            <Text style={styles.statText}>Avg: {stat.avg.toFixed(1)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statText}>
              Most common: {getLevelText(habit, stat.mostCommon)}
            </Text>
          </View>
          <View style={styles.levelDistribution}>
            {habit.levels.map((level, index) => (
              <View 
                key={`${habit.id}-stat-${index}`}
                style={[
                  styles.statLevelDot,
                  { backgroundColor: getLevelColor(index) }
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📊 Statistics</Text>
        <View style={styles.yearSelector}>
          <TouchableOpacity onPress={() => changeYear(-1)}>
            <Text style={styles.yearNav}>◀</Text>
          </TouchableOpacity>
          <Text style={styles.yearText}>{selectedYear}</Text>
          <TouchableOpacity onPress={() => changeYear(1)}>
            <Text style={styles.yearNav}>▶</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.statsContainer}>
        {habits.map(habit => renderHabitStat(habit))}
      </View>

      <View style={styles.legendContainer}>
        <Text style={styles.legendTitle}>Level Legend</Text>
        <View style={styles.legendItems}>
          {habits.length > 0 && habits[0].levels.map((level, index) => (
            <View key={`legend-${index}`} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: getLevelColor(index) }]} />
              <Text style={styles.legendText}>{level}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  yearSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearNav: {
    fontSize: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  yearText: {
    fontSize: 18,
    fontWeight: '600',
    marginHorizontal: 20,
  },
  statsContainer: {
    padding: 15,
  },
  habitStatItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  habitStatIcon: {
    fontSize: 30,
    marginRight: 15,
  },
  habitStatInfo: {
    flex: 1,
  },
  habitStatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  statRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  statText: {
    fontSize: 14,
    color: '#666',
    marginRight: 15,
  },
  levelDistribution: {
    flexDirection: 'row',
    marginTop: 5,
  },
  statLevelDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginRight: 5,
  },
  noDataText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  legendContainer: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 15,
    marginBottom: 5,
  },
  legendDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 5,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
});

export default StatsScreen;