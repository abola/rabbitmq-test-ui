import React from 'react';
import { Card, Col, Row, Statistic, Typography, Spin, Alert } from 'antd';
import {
  SwapOutlined,
  InboxOutlined,
  TeamOutlined,
  MessageOutlined,
  NodeIndexOutlined,
  ApiOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { overviewApi } from '../../api/overview';
import { useConnectionStore } from '../../stores/connectionStore';

const Dashboard: React.FC = () => {
  const { setConnected, setClusterInfo } = useConnectionStore();

  const { data: overview, isLoading, error } = useQuery({
    queryKey: ['overview'],
    queryFn: async () => {
      const data = await overviewApi.get();
      setConnected(true);
      setClusterInfo(data.rabbitmq_version, data.cluster_name);
      return data;
    },
    refetchInterval: 5000,
  });

  if (error) {
    setConnected(false);
    return <Alert type="error" message="Cannot connect to RabbitMQ" description={String(error)} showIcon />;
  }

  if (isLoading || !overview) {
    return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  }

  const { object_totals: obj, queue_totals: qt, message_stats: ms } = overview;

  return (
    <div>
      <Typography.Title level={3}>Dashboard</Typography.Title>

      <Row gutter={[16, 16]}>
        <Col xs={12} sm={8} lg={4}>
          <Card>
            <Statistic title="Exchanges" value={obj.exchanges} prefix={<SwapOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card>
            <Statistic title="Queues" value={obj.queues} prefix={<InboxOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card>
            <Statistic title="Connections" value={obj.connections} prefix={<NodeIndexOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card>
            <Statistic title="Channels" value={obj.channels} prefix={<ApiOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card>
            <Statistic title="Consumers" value={obj.consumers} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col xs={12} sm={8} lg={4}>
          <Card>
            <Statistic title="Messages" value={qt.messages} prefix={<MessageOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} sm={8}>
          <Card title="Messages Ready">
            <Statistic value={qt.messages_ready} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card title="Messages Unacked">
            <Statistic value={qt.messages_unacknowledged} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card title="Publish Rate">
            <Statistic value={ms?.publish_details?.rate || 0} suffix="msg/s" precision={1} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <Card title="Cluster Info" size="small">
            <p><strong>Node:</strong> {overview.node}</p>
            <p><strong>RabbitMQ:</strong> {overview.rabbitmq_version}</p>
            <p><strong>Erlang:</strong> {overview.erlang_version}</p>
            <p><strong>Management:</strong> {overview.management_version}</p>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
