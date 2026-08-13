import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import StorageService from '../services/StorageService';

const YearScreen = ({ route, navigation }) => {
  const { year } = route.params || { year: new Date().getFullYear() };
  const [habits, setHabits] = useState([]);
  const [yearLogs, setYearLogs] = useState({});
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [habitStats, setHabitStats] = useState({});

  useEffect(() => {
    loadYearData();
  }, [year]);

  const loadYearData = async () => {
    try {
      const habitsData = await StorageService.getHabits();
      setHabits(habitsData);
      
      const logs = await StorageService.getHabitLogsForYear(year);
      setYearLogs(logs);
      
      // Calculate statistics for each habit
      const stats = {};
      habitsData.forEach(habit => {
        const habitValues = [];
        Object.keys(logs).forEach(dateKey => {
          if (logs[dateKey][habit.id] !== undefined) {
            habitValues.push(logs[dateKey][habit.id]);
          }
        });
        
        if (habitValues.length > 0) {
          const sum = habitValues.reduce((a, b) => a + b, 0);
          const avg = sum / habitValues.length;
          const max = Math.max(...habitValues);
          const min = Math.min(...habitValues);
          
          // Count frequency of each level
          const frequency = {};
          habitValues.forEach(val => {
            frequency[val] = (frequency[val] || 0) + 1;
          });
          
          let mostFrequent = null;
          let maxFreq = 0;
          Object.keys(frequency).forEach(key => {
            if (frequency[key] > maxFreq) {
              maxFreq = frequency[key];
              mostFrequent = parseInt(key);
            }
          });
          
          stats[habit.id] = {
            total: habitValues.length,
            avg: avg,
            max: max,
            min: min,
            mostFrequent: mostFrequent,
            frequency: frequency,
          };
        }
      });
      
      setHabitStats(stats);
    } catch (error) {
      console.error('Error loading year data:', error);
      Alert.alert('Error', 'Failed to load year data');
    }
  };

  const getLevelColor = (index) => {
    const colors = ['#FF6B6B', '#FECB6E', '#4ECB71', '#4ECDC4', '#45B7D1'];
    return colors[index] || '#ccc';
  };

  const getLevelText = (habit, index) => {
    if (index === null || index === undefined || index === -1) return 'N/A';
    return habit.levels[index] || 'N/A';
  };

  const renderMonthOverview = (monthIndex) => {
    const monthName = new Date(year, monthIndex).toLocaleString('default', { month: 'long' });
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const firstDay = new Date(year, monthIndex, 1).getDay();
    
    // Get logs for this month
    const monthLogs = {};
    Object.keys(yearLogs).forEach(dateKey => {
      const [logYear, logMonth, logDay] = dateKey.split('-').map(Number);
      if (logYear === year && logMonth === monthIndex + 1) {
        monthLogs[logDay] = yearLogs[dateKey];
      }
    });

    return (
      <View key={monthIndex} style={styles.monthContainer}>
        <Text style={styles.monthTitle}>{monthName}</Text>
        <View style={styles.weekDays}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => (
            <Text key={day} style={styles.weekDayText}>{day}</Text>
          ))}
        </View>
        <View style={styles.daysGrid}>
          {Array.from({ length: firstDay }, (_, i) => (
            <View key={`empty-${i}`} style={styles.dayCell} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const dayLogs = monthLogs[day] || {};
            const isToday = day === new Date().getDate() && 
                           monthIndex === new Date().getMonth() && 
                           year === new Date().getFullYear();
            
            return (
              <TouchableOpacity
                key={`day-${day}`}
                style={[
                  styles.dayCell,
                  isToday && styles.todayCell,
                ]}
                onPress={() => {
                  navigation.navigate('Main', {
                    screen: 'Home',
                    params: {
                      selectedYear: year,
                      selectedMonth: monthIndex + 1,
                      selectedDay: day,
                    },
                  });
                }}
              >
                <Text style={[styles.dayText, isToday && styles.todayText]}>
                  {day}
                </Text>
                <View style={styles.dayHabits}>
                  {habits.slice(0, 3).map(habit => (
                    <View
                      key={habit.id}
                      style={[
                        styles.habitDot,
                        { 
                          backgroundColor: dayLogs[habit.id] !== undefined ? 
                            getLevelColor(dayLogs[habit.id]) : 
                            '#e0e0e0',
                          opacity: dayLogs[habit.id] !== undefined ? 1 : 0.3,
                        }
                      ]}
                    />
                  ))}
                  {habits.length > 3 && (
                    <Text style={styles.moreHabits}>+{habits.length - 3}</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderHabitSummary = () => {
    return (
      <View style={styles.summaryContainer}>
        <Text style={styles.summaryTitle}>📊 Year Summary</Text>
        {habits.map(habit => {
          const stats = habitStats[habit.id];
          if (!stats) {
            return (
              <View key={habit.id} style={styles.habitSummaryItem}>
                <Text style={styles.habitSummaryIcon}>{habit.icon}</Text>
                <View style={styles.habitSummaryInfo}>
                  <Text style={styles.habitSummaryName}>{habit.name}</Text>
                  <Text style={styles.noDataText}>No data logged</Text>
                </View>
              </View>
            );
          }
          
          return (
            <View key={habit.id} style={styles.habitSummaryItem}>
              <Text style={styles.habitSummaryIcon}>{habit.icon}</Text>
              <View style={styles.habitSummaryInfo}>
                <Text style={styles.habitSummaryName}>{habit.name}</Text>
                <View style={styles.summaryStats}>
                  <Text style={styles.summaryStat}>
                    Days: {stats.total}
                  </Text>
                  <Text style={styles.summaryStat}>
                    Avg: {stats.avg.toFixed(1)}
                  </Text>
                  <Text style={styles.summaryStat}>
                    Most: {getLevelText(habit, stats.mostFrequent)}
                  </Text>
                </View>
                <View style={styles.summaryLevels}>
                  {habit.levels.map((level, index) => {
                    const count = stats.frequency[index] || 0;
                    const percentage = (count / stats.total) * 100;
                    return (
                      <View key={`${habit.id}-level-${index}`} style={styles.levelBarContainer}>
                        <View style={styles.levelBarLabel}>
                          <View style={[styles.levelDot, { backgroundColor: getLevelColor(index) }]} />
                          <Text style={styles.levelBarText}>{level}</Text>
                        </View>
                        <View style={styles.levelBarTrack}>
                          <View 
                            style={[
                              styles.levelBarFill,
                              { 
                                width: `${percentage}%`,
                                backgroundColor: getLevelColor(index),
                              }
                            ]} 
                          />
                        </View>
                        <Text style={styles.levelBarCount}>{count}</Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{year}</Text>
        <View style={styles.yearNav}>
          <TouchableOpacity 
            onPress={() => {
              navigation.replace('Year', { year: year - 1 });
            }}
          >
            <Text style={styles.yearNavText}>◀</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => {
              navigation.replace('Year', { year: year + 1 });
            }}
          >
            <Text style={styles.yearNavText}>▶</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.legendContainer}>
        <Text style={styles.legendTitle}>Color Legend</Text>
        <View style={styles.legendItems}>
          {habits.length > 0 && habits[0].levels.map((level, index) => (
            <View key={`legend-${index}`} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: getLevelColor(index) }]} />
              <Text style={styles.legendText}>{level}</Text>
            </View>
          ))}
        </View>
        <View style={styles.legendNote}>
          <View style={[styles.legendDot, { backgroundColor: '#e0e0e0' }]} />
          <Text style={styles.legendText}>No Data</Text>
        </View>
      </View>

      {renderHabitSummary()}

      <View style={styles.monthsContainer}>
        <Text style={styles.monthsTitle}>📅 Monthly View</Text>
        {Array.from({ length: 12 }, (_, i) => renderMonthOverview(i))}
      </View>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={styles.footerButton}
          onPress={() => {
            navigation.navigate('Main', {
              screen: 'Home',
              params: {
                selectedYear: year,
                selectedMonth: new Date().getMonth() + 1,
                selectedDay: new Date().getDate(),
              },
            });
          }}
        >
          <Text style={styles.footerButtonText}>Go to Today</Text>
        </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 5,
  },
  backButtonText: {
    fontSize: 16,
    color: '#1976d2',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  yearNav: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  yearNavText: {
    fontSize: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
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
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  legendItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 5,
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
  legendNote: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  summaryContainer: {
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
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  habitSummaryItem: {
    flexDirection: 'row',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  habitSummaryIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  habitSummaryInfo: {
    flex: 1,
  },
  habitSummaryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  summaryStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  summaryStat: {
    fontSize: 13,
    color: '#666',
    marginRight: 15,
  },
  summaryLevels: {
    marginTop: 5,
  },
  levelBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  levelBarLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 70,
  },
  levelDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 5,
  },
  levelBarText: {
    fontSize: 11,
    color: '#666',
  },
  levelBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: '#f0f0f0',
    borderRadius: 3,
    marginHorizontal: 8,
    overflow: 'hidden',
  },
  levelBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  levelBarCount: {
    fontSize: 11,
    color: '#666',
    width: 25,
    textAlign: 'right',
  },
  noDataText: {
    fontSize: 13,
    color: '#999',
    fontStyle: 'italic',
  },
  monthsContainer: {
    padding: 15,
  },
  monthsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  monthContainer: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  weekDays: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: '#f0f0f0',
  },
  todayCell: {
    backgroundColor: '#e3f2fd',
    borderRadius: 4,
  },
  dayText: {
    fontSize: 10,
    color: '#333',
    fontWeight: '500',
  },
  todayText: {
    color: '#1976d2',
    fontWeight: 'bold',
  },
  dayHabits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 2,
  },
  habitDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 1,
    marginVertical: 1,
  },
  moreHabits: {
    fontSize: 8,
    color: '#999',
    marginLeft: 2,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerButton: {
    backgroundColor: '#1976d2',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  footerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default YearScreen;