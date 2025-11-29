import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import axios from 'axios';

// Типы данных из твоего API
interface TopWorker {
  worker_name: string;
  total_assembled: string;
}

interface BestDay {
  assembly_date: string;
  quantity: string;
  product_name: string;
}

interface MonthlyEarning {
  worker_name: string;
  total_earnings: string;
}

interface WorkerReport {
  worker_name: string;
  assembly_date: string;
  total_assembled: string;
  total_cost: string;
}

interface DetailedReport {
  worker_name: string;
  assembly_date: string;
  product_name: string;
  quantity: string;
  work_cost: string;
}

interface AssemblyData {
  assembly_date: string;
  worker_name: string;
  product_code: string;
  product_name: string;
  quantity: string;
  work_cost: string;
}

interface ApiResponse {
  top_worker: TopWorker;
  best_day: BestDay;
  monthly_earnings: MonthlyEarning[];
  worst_worker: TopWorker;
  workers_report: WorkerReport[];
  workers_detailed_report: DetailedReport[];
  all_data: AssemblyData[];
}

// Функции для безопасного преобразования
const parseNumber = (value: string | number | undefined): number => {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? 0 : parsed;
};

const formatCurrency = (value: string | number | undefined): string => {
  return parseNumber(value).toFixed(2);
};

const formatNumber = (value: string | number | undefined): string => {
  return parseNumber(value).toString();
};

const API_URL = 'http://192.168.110.195/worker_report.php';

const App: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async (): Promise<void> => {
    try {
      setError(null);
      console.log('Загрузка данных с API...');

      const response = await axios.get<ApiResponse>(API_URL, {
        timeout: 10000,
      });

      console.log('Данные получены:', response.data);
      setData(response.data);
    } catch (err: any) {
      console.error('Ошибка загрузки:', err);

      let errorMessage = 'Неизвестная ошибка';

      if (err.code === 'ECONNABORTED') {
        errorMessage = 'Таймаут подключения к серверу';
      } else if (err.response) {
        errorMessage = `Ошибка сервера: ${err.response.status}`;
      } else if (err.request) {
        errorMessage = 'Не удалось подключиться к серверу';
      } else {
        errorMessage = err.message || 'Ошибка при загрузке данных';
      }

      setError(errorMessage);
      Alert.alert('Ошибка', errorMessage);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = (): void => {
    setRefreshing(true);
    fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return (
        <View style={styles.center}>
          <StatusBar style="auto" />
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Загрузка данных с сервера...</Text>
        </View>
    );
  }

  if (error) {
    return (
        <View style={styles.center}>
          <StatusBar style="auto" />
          <Text style={styles.errorText}>Ошибка: {error}</Text>
          <Text style={styles.retryText} onPress={fetchData}>
            Нажмите для повторной попытки
          </Text>
        </View>
    );
  }

  if (!data) {
    return (
        <View style={styles.center}>
          <StatusBar style="auto" />
          <Text style={styles.errorText}>Данные не получены</Text>
          <Text style={styles.retryText} onPress={fetchData}>
            Нажмите для повторной попытки
          </Text>
        </View>
    );
  }

  return (
      <ScrollView
          style={styles.container}
          refreshControl={
            <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#4CAF50']}
                tintColor="#4CAF50"
            />
          }
      >
        <StatusBar style="auto" />
        <Text style={styles.title}>📊 Отчет по сборщикам</Text>
        <Text style={styles.subtitle}>Данные загружены с API</Text>

        {/* Лучший сборщик */}
        {data.top_worker && (
            <View style={[styles.card, styles.bestCard]}>
              <Text style={styles.cardTitle}>🏆 Лучший сборщик</Text>
              <Text style={styles.cardText}>Имя: {data.top_worker.worker_name}</Text>
              <Text style={styles.cardText}>Собрано: {formatNumber(data.top_worker.total_assembled)} шт.</Text>
            </View>
        )}

        {/* Лучший день */}
        {data.best_day && (
            <View style={[styles.card, styles.bestDayCard]}>
              <Text style={styles.cardTitle}>📅 Лучший день</Text>
              <Text style={styles.cardText}>Дата: {data.best_day.assembly_date}</Text>
              <Text style={styles.cardText}>Изделие: {data.best_day.product_name}</Text>
              <Text style={styles.cardText}>Количество: {formatNumber(data.best_day.quantity)} шт.</Text>
            </View>
        )}

        {/* Зарплаты */}
        {data.monthly_earnings && data.monthly_earnings.length > 0 && (
            <View style={[styles.card, styles.earningsCard]}>
              <Text style={styles.cardTitle}>💰 Зарплаты за месяц</Text>
              {data.monthly_earnings.map((earning, index) => (
                  <View key={index} style={styles.workerItem}>
                    <Text style={styles.workerName}>{earning.worker_name}</Text>
                    <Text style={styles.workerStats}>
                      {formatCurrency(earning.total_earnings)} руб.
                    </Text>
                  </View>
              ))}
            </View>
        )}

        {/* Худший сборщик */}
        {data.worst_worker && (
            <View style={[styles.card, styles.worstCard]}>
              <Text style={styles.cardTitle}>📉 Отстающий сборщик</Text>
              <Text style={styles.cardText}>Имя: {data.worst_worker.worker_name}</Text>
              <Text style={styles.cardText}>Собрано: {formatNumber(data.worst_worker.total_assembled)} шт.</Text>
            </View>
        )}

        {/* Ведомость рабочих дней */}
        {data.workers_report && data.workers_report.length > 0 && (
            <View style={[styles.card, styles.reportCard]}>
              <Text style={styles.cardTitle}>📊 Ведомость рабочих дней</Text>
              {data.workers_report.slice(0, 10).map((report, index) => (
                  <View key={index} style={styles.reportItem}>
                    <Text style={styles.reportDate}>{report.assembly_date}</Text>
                    <Text style={styles.reportWorker}>{report.worker_name}</Text>
                    <Text style={styles.reportStats}>
                      {formatNumber(report.total_assembled)} шт. / {formatCurrency(report.total_cost)} руб.
                    </Text>
                  </View>
              ))}
            </View>
        )}

        {/* Детальная информация */}
        {data.workers_detailed_report && data.workers_detailed_report.length > 0 && (
            <View style={[styles.card, styles.detailedCard]}>
              <Text style={styles.cardTitle}>🔍 Детальная информация</Text>
              {data.workers_detailed_report.slice(0, 5).map((item, index) => (
                  <View key={index} style={styles.reportItem}>
                    <Text style={styles.reportDate}>{item.assembly_date}</Text>
                    <Text style={styles.reportWorker}>{item.worker_name}</Text>
                    <Text style={styles.reportStats}>
                      {item.product_name}: {formatNumber(item.quantity)} шт.
                    </Text>
                  </View>
              ))}
            </View>
        )}

        {/* Статистика */}
        {data.all_data && data.all_data.length > 0 && (
            <View style={[styles.card, styles.statsCard]}>
              <Text style={styles.cardTitle}>📈 Статистика</Text>
              <Text style={styles.cardText}>
                Всего записей: {data.all_data.length}
              </Text>
              <Text style={styles.cardText}>
                Уникальных сборщиков: {new Set(data.all_data.map(item => item.worker_name)).size}
              </Text>
              <Text style={styles.cardText}>
                Период: с {data.all_data[0]?.assembly_date} по {data.all_data[data.all_data.length - 1]?.assembly_date}
              </Text>
            </View>
        )}

        {/* Отладочная информация - ПОЛНАЯ ВЕРСИЯ */}
        <View style={[styles.card, styles.debugCard]}>
          <Text style={styles.cardTitle}>🐛 Отладочная информация</Text>

          <Text style={styles.debugSection}>Top Worker:</Text>
          <Text style={styles.debugText}>
            {JSON.stringify(data.top_worker, null, 2)}
          </Text>

          <Text style={styles.debugSection}>Best Day:</Text>
          <Text style={styles.debugText}>
            {JSON.stringify(data.best_day, null, 2)}
          </Text>

          <Text style={styles.debugSection}>Monthly Earnings (первые 2):</Text>
          <Text style={styles.debugText}>
            {JSON.stringify(data.monthly_earnings?.slice(0, 2), null, 2)}
          </Text>

          <Text style={styles.debugSection}>Worst Worker:</Text>
          <Text style={styles.debugText}>
            {JSON.stringify(data.worst_worker, null, 2)}
          </Text>

          <Text style={styles.debugSection}>Workers Report (первые 2):</Text>
          <Text style={styles.debugText}>
            {JSON.stringify(data.workers_report?.slice(0, 2), null, 2)}
          </Text>

          <Text style={styles.debugSection}>Всего данных:</Text>
          <Text style={styles.debugText}>
            Monthly Earnings: {data.monthly_earnings?.length || 0} записей
          </Text>
          <Text style={styles.debugText}>
            Workers Report: {data.workers_report?.length || 0} записей
          </Text>
          <Text style={styles.debugText}>
            Detailed Report: {data.workers_detailed_report?.length || 0} записей
          </Text>
          <Text style={styles.debugText}>
            All Data: {data.all_data?.length || 0} записей
          </Text>
        </View>
      </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
    fontStyle: 'italic',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    fontSize: 18,
    textAlign: 'center',
    color: '#f44336',
    marginBottom: 20,
  },
  retryText: {
    fontSize: 16,
    color: '#2196F3',
    textDecorationLine: 'underline',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  bestCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#4CAF50',
  },
  bestDayCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#2196F3',
  },
  earningsCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#FF9800',
  },
  worstCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#F44336',
  },
  reportCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#9C27B0',
  },
  detailedCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#607D8B',
  },
  statsCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#795548',
  },
  debugCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#FF5722',
    backgroundColor: '#FFF3E0',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  cardText: {
    fontSize: 16,
    marginBottom: 5,
    color: '#555',
  },
  workerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  workerName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  workerStats: {
    fontSize: 14,
    color: '#666',
  },
  reportItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  reportDate: {
    fontSize: 14,
    color: '#888',
    marginBottom: 2,
  },
  reportWorker: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  reportStats: {
    fontSize: 14,
    color: '#666',
  },
  debugSection: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#D84315',
    marginTop: 8,
    marginBottom: 2,
  },
  debugText: {
    fontSize: 10,
    color: '#5D4037',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
});

export default App;