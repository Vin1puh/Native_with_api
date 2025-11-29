import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TouchableOpacity,
  SectionList,
  Dimensions
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import axios from 'axios';

// Типы данных из API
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

// Интерфейсы для отдельных ответов API
interface TopWorkerResponse {
  top_worker: TopWorker;
  best_day: BestDay;
}

interface MonthlyEarningsResponse {
  monthly_earnings: MonthlyEarning[];
}

interface WorstWorkerResponse {
  worst_worker: TopWorker;
}

interface WorkersReportResponse {
  workers_report: WorkerReport[];
}

interface DetailedReportResponse {
  workers_detailed_report: DetailedReport[];
}

interface AllDataResponse {
  all_data: AssemblyData[];
}

interface SummaryResponse {
  top_worker: TopWorker;
  best_day: BestDay;
  worst_worker: TopWorker;
}

// Базовый URL API
const API_BASE_URL = 'http://192.168.110.195/api';

// Функции для безопасного преобразования - ДОБАВЛЕНО!
const parseNumber = (value: string | number | undefined): number => {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return value;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? 0 : parsed;
};

const formatCurrency = (value: string | number | undefined): string => {
  return parseNumber(value).toFixed(2) + ' ₽';
};

const formatNumber = (value: string | number | undefined): string => {
  return parseNumber(value).toString();
};

const formatDate = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
  } catch {
    return dateString;
  }
};


// Компонент карточки
const Card: React.FC<{ title: string; children: React.ReactNode; color?: string }> = ({
                                                                                        title,
                                                                                        children,
                                                                                        color = '#4CAF50'
                                                                                      }) => (
    <View style={[styles.card, { borderLeftColor: color }]}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
);

// Компонент элемента списка
const ListItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
    <View style={styles.listItem}>
      <Text style={styles.listLabel}>{label}</Text>
      <Text style={styles.listValue}>{value}</Text>
    </View>
);

const App: React.FC = () => {
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('summary');
  const [data, setData] = useState<{
    summary?: SummaryResponse;
    topWorker?: TopWorkerResponse;
    monthlyEarnings?: MonthlyEarningsResponse;
    worstWorker?: WorstWorkerResponse;
    workersReport?: WorkersReportResponse;
    detailedReport?: DetailedReportResponse;
    allData?: AllDataResponse;
  }>({});

  const [error, setError] = useState<string | null>(null);

  // Функция для загрузки данных по конкретному эндпоинту
  const fetchEndpoint = async <T,>(endpoint: string): Promise<T | null> => {
    try {
      const response = await axios.get<T>(`${API_BASE_URL}/${endpoint}.php`, {
        timeout: 10000,
      });
      return response.data;
    } catch (err: any) {
      console.error(`Ошибка загрузки ${endpoint}:`, err);
      return null;
    }
  };

  // Загрузка данных для активной вкладки
  const loadTabData = async (tab: string): Promise<void> => {
    try {
      setError(null);
      let newData;

      switch (tab) {
        case 'summary':
          newData = await fetchEndpoint<SummaryResponse>('summary');
          if (newData) {
            setData(prev => ({ ...prev, summary: newData as SummaryResponse }));
          }
          break;

        case 'top_worker':
          newData = await fetchEndpoint<TopWorkerResponse>('top_worker');
          if (newData) {
            setData(prev => ({ ...prev, topWorker: newData as TopWorkerResponse }));
          }
          break;

        case 'monthly_earnings':
          newData = await fetchEndpoint<MonthlyEarningsResponse>('monthly_earnings');
          if (newData) {
            setData(prev => ({ ...prev, monthlyEarnings: newData as MonthlyEarningsResponse }));
          }
          break;

        case 'worst_worker':
          newData = await fetchEndpoint<WorstWorkerResponse>('worst_worker');
          if (newData) {
            setData(prev => ({ ...prev, worstWorker: newData as WorstWorkerResponse }));
          }
          break;

        case 'workers_report':
          newData = await fetchEndpoint<WorkersReportResponse>('workers_report');
          if (newData) {
            setData(prev => ({ ...prev, workersReport: newData as WorkersReportResponse }));
          }
          break;

        case 'detailed_report':
          newData = await fetchEndpoint<DetailedReportResponse>('workers_detailed_report');
          if (newData) {
            setData(prev => ({ ...prev, detailedReport: newData as DetailedReportResponse }));
          }
          break;

        case 'all_data':
          newData = await fetchEndpoint<AllDataResponse>('all_data');
          if (newData) {
            setData(prev => ({ ...prev, allData: newData as AllDataResponse }));
          }
          break;
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Ошибка при загрузке данных';
      setError(errorMessage);
      Alert.alert('Ошибка', errorMessage);
    }
  };

  // Первоначальная загрузка
  useEffect(() => {
    loadTabData('summary');
  }, []);

  const onRefresh = (): void => {
    setRefreshing(true);
    loadTabData(activeTab).finally(() => setRefreshing(false));
  };

  const handleTabPress = (tab: string): void => {
    setActiveTab(tab);
    if (!data[tab as keyof typeof data]) {
      loadTabData(tab);
    }
  };

  // Рендер контента в зависимости от активной вкладки
  const renderContent = (): React.ReactNode => {
    switch (activeTab) {
      case 'summary':
        return renderSummary();
      case 'top_worker':
        return renderTopWorker();
      case 'monthly_earnings':
        return renderMonthlyEarnings();
      case 'worst_worker':
        return renderWorstWorker();
      case 'workers_report':
        return renderWorkersReport();
      case 'detailed_report':
        return renderDetailedReport();
      case 'all_data':
        return renderAllData();
      default:
        return renderSummary();
    }
  };

  const renderSummary = (): React.ReactNode => {
    const { summary } = data;
    if (!summary) return <Text style={styles.noData}>Нет данных</Text>;

    return (
        <View>
          {summary.top_worker && (
              <Card title="🏆 Лучший сборщик" color="#4CAF50">
                <ListItem label="Имя" value={summary.top_worker.worker_name} />
                <ListItem label="Собрано" value={formatNumber(summary.top_worker.total_assembled) + ' шт.'} />
              </Card>
          )}

          {summary.best_day && (
              <Card title="📅 Лучший день" color="#2196F3">
                <ListItem label="Дата" value={formatDate(summary.best_day.assembly_date)} />
                <ListItem label="Изделие" value={summary.best_day.product_name} />
                <ListItem label="Количество" value={formatNumber(summary.best_day.quantity) + ' шт.'} />
              </Card>
          )}

          {summary.worst_worker && (
              <Card title="📉 Отстающий сборщик" color="#F44336">
                <ListItem label="Имя" value={summary.worst_worker.worker_name} />
                <ListItem label="Собрано" value={formatNumber(summary.worst_worker.total_assembled) + ' шт.'} />
              </Card>
          )}
        </View>
    );
  };

  const renderTopWorker = (): React.ReactNode => {
    const { topWorker } = data;
    if (!topWorker) return <Text style={styles.noData}>Нет данных</Text>;

    return (
        <View>
          {topWorker.top_worker && (
              <Card title="🏆 Лучший сборщик" color="#4CAF50">
                <ListItem label="Имя" value={topWorker.top_worker.worker_name} />
                <ListItem label="Всего собрано" value={formatNumber(topWorker.top_worker.total_assembled) + ' шт.'} />
              </Card>
          )}

          {topWorker.best_day && (
              <Card title="📅 Лучший день" color="#2196F3">
                <ListItem label="Дата" value={formatDate(topWorker.best_day.assembly_date)} />
                <ListItem label="Изделие" value={topWorker.best_day.product_name} />
                <ListItem label="Количество" value={formatNumber(topWorker.best_day.quantity) + ' шт.'} />
              </Card>
          )}
        </View>
    );
  };

  const renderMonthlyEarnings = (): React.ReactNode => {
    const { monthlyEarnings } = data;
    if (!monthlyEarnings?.monthly_earnings?.length) return <Text style={styles.noData}>Нет данных</Text>;

    return (
        <Card title="💰 Зарплаты за месяц" color="#FF9800">
          {monthlyEarnings.monthly_earnings.map((earning, index) => (
              <View key={index} style={styles.earningItem}>
                <Text style={styles.workerName}>{earning.worker_name}</Text>
                <Text style={styles.earningAmount}>{formatCurrency(earning.total_earnings)}</Text>
              </View>
          ))}
        </Card>
    );
  };

  const renderWorstWorker = (): React.ReactNode => {
    const { worstWorker } = data;
    if (!worstWorker?.worst_worker) return <Text style={styles.noData}>Нет данных</Text>;

    return (
        <Card title="📉 Отстающий сборщик" color="#F44336">
          <ListItem label="Имя" value={worstWorker.worst_worker.worker_name} />
          <ListItem label="Собрано" value={formatNumber(worstWorker.worst_worker.total_assembled) + ' шт.'} />
        </Card>
    );
  };

  const renderWorkersReport = (): React.ReactNode => {
    const { workersReport } = data;
    if (!workersReport?.workers_report?.length) return <Text style={styles.noData}>Нет данных</Text>;

    return (
        <Card title="📊 Ведомость рабочих дней" color="#9C27B0">
          {workersReport.workers_report.slice(0, 15).map((report, index) => (
              <View key={index} style={styles.reportItem}>
                <Text style={styles.reportDate}>{formatDate(report.assembly_date)}</Text>
                <Text style={styles.reportWorker}>{report.worker_name}</Text>
                <Text style={styles.reportStats}>
                  {formatNumber(report.total_assembled)} шт. / {formatCurrency(report.total_cost)}
                </Text>
              </View>
          ))}
          {workersReport.workers_report.length > 15 && (
              <Text style={styles.moreText}>... и еще {workersReport.workers_report.length - 15} записей</Text>
          )}
        </Card>
    );
  };

  const renderDetailedReport = (): React.ReactNode => {
    const { detailedReport } = data;
    if (!detailedReport?.workers_detailed_report?.length) return <Text style={styles.noData}>Нет данных</Text>;

    return (
        <Card title="🔍 Детальная информация" color="#607D8B">
          {detailedReport.workers_detailed_report.slice(0, 10).map((item, index) => (
              <View key={index} style={styles.detailedItem}>
                <Text style={styles.detailedDate}>{formatDate(item.assembly_date)}</Text>
                <View style={styles.detailedRow}>
                  <Text style={styles.detailedWorker}>{item.worker_name}</Text>
                  <Text style={styles.detailedProduct}>{item.product_name}</Text>
                </View>
                <Text style={styles.detailedStats}>
                  {formatNumber(item.quantity)} шт. / {formatCurrency(item.work_cost)}
                </Text>
              </View>
          ))}
          {detailedReport.workers_detailed_report.length > 10 && (
              <Text style={styles.moreText}>... и еще {detailedReport.workers_detailed_report.length - 10} записей</Text>
          )}
        </Card>
    );
  };

  const renderAllData = (): React.ReactNode => {
    const { allData } = data;
    if (!allData?.all_data?.length) return <Text style={styles.noData}>Нет данных</Text>;

    return (
        <Card title="📈 Все данные" color="#795548">
          <ListItem label="Всего записей" value={allData.all_data.length.toString()} />
          <ListItem
              label="Уникальных сборщиков"
              value={new Set(allData.all_data.map(item => item.worker_name)).size.toString()}
          />
          <ListItem
              label="Период"
              value={`${formatDate(allData.all_data[0]?.assembly_date)} - ${formatDate(allData.all_data[allData.all_data.length - 1]?.assembly_date)}`}
          />

          <Text style={styles.sampleTitle}>Примеры данных (первые 5):</Text>
          {allData.all_data.slice(0, 5).map((item, index) => (
              <View key={index} style={styles.allDataItem}>
                <Text style={styles.allDataDate}>{formatDate(item.assembly_date)}</Text>
                <Text style={styles.allDataWorker}>{item.worker_name}</Text>
                <Text style={styles.allDataProduct}>{item.product_name}</Text>
                <Text style={styles.allDataStats}>
                  {formatNumber(item.quantity)} шт. / {formatCurrency(item.work_cost)}
                </Text>
              </View>
          ))}
          {allData.all_data.length > 5 && (
              <Text style={styles.moreText}>... и еще {allData.all_data.length - 5} записей</Text>
          )}
        </Card>
    );
  };

  const tabs = [
    { key: 'summary', label: 'Сводка', icon: '📊' },
    { key: 'top_worker', label: 'Лучший', icon: '🏆' },
    { key: 'monthly_earnings', label: 'Зарплаты', icon: '💰' },
    { key: 'worst_worker', label: 'Отстающий', icon: '📉' },
    { key: 'workers_report', label: 'Отчет', icon: '📋' },
    { key: 'detailed_report', label: 'Детально', icon: '🔍' },
    { key: 'all_data', label: 'Все данные', icon: '📈' },
  ];

  return (
      <View style={styles.container}>
        <StatusBar style="auto" />

        {/* Заголовок */}
        <View style={styles.header}>
          <Text style={styles.title}>📊 Assembly Tracker</Text>
          <Text style={styles.subtitle}>Отчеты по сборщикам</Text>
        </View>

        {/* Навигационные вкладки */}
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabContainer}
            contentContainerStyle={styles.tabContent}
        >
          {tabs.map(tab => (
              <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.tab,
                    activeTab === tab.key && styles.activeTab
                  ]}
                  onPress={() => handleTabPress(tab.key)}
              >
                <Text style={[
                  styles.tabIcon,
                  activeTab === tab.key && styles.activeTabText
                ]}>
                  {tab.icon}
                </Text>
                <Text style={[
                  styles.tabText,
                  activeTab === tab.key && styles.activeTabText
                ]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Контент */}
        <ScrollView
            style={styles.content}
            refreshControl={
              <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#4CAF50']}
                  tintColor="#4CAF50"
              />
            }
        >
          {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Ошибка: {error}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={() => loadTabData(activeTab)}>
                  <Text style={styles.retryButtonText}>Повторить</Text>
                </TouchableOpacity>
              </View>
          ) : (
              renderContent()
          )}
        </ScrollView>
      </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingTop: 50,
    paddingBottom: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  tabContainer: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    maxHeight: 100,
    borderBottomColor: '#e0e0e0',
  },
  tabContent: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    minWidth: 80,
  },
  activeTab: {
    backgroundColor: '#4CAF50',
  },
  tabIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  activeTabText: {
    color: '#ffffff',
  },
  content: {
    flex: 1,
    padding: 10,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  listLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  listValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    flex: 1,
    textAlign: 'right',
  },
  earningItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  workerName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  earningAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF9800',
  },
  reportItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  reportDate: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2,
  },
  reportWorker: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  reportStats: {
    fontSize: 14,
    color: '#666',
  },
  detailedItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailedDate: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2,
  },
  detailedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  detailedWorker: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  detailedProduct: {
    fontSize: 14,
    color: '#666',
  },
  detailedStats: {
    fontSize: 13,
    color: '#888',
  },
  allDataItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  allDataDate: {
    fontSize: 11,
    color: '#888',
  },
  allDataWorker: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  allDataProduct: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  allDataStats: {
    fontSize: 12,
    color: '#888',
  },
  sampleTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
    marginBottom: 8,
  },
  moreText: {
    fontSize: 12,
    color: '#888',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
  },
  noData: {
    textAlign: 'center',
    fontSize: 16,
    color: '#999',
    marginTop: 20,
  },
  errorContainer: {
    backgroundColor: '#ffebee',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 6,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '500',
  },
});

export default App;