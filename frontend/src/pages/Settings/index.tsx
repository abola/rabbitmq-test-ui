import React from 'react';
import { Typography, Card, Descriptions, Tag } from 'antd';
import { useConnectionStore } from '../../stores/connectionStore';

const Settings: React.FC = () => {
  const { connected, rabbitmqVersion, clusterName } = useConnectionStore();

  return (
    <div>
      <Typography.Title level={3}>Settings</Typography.Title>
      <Card title="Connection Info">
        <Descriptions column={1}>
          <Descriptions.Item label="Status">
            <Tag color={connected ? 'green' : 'red'}>{connected ? 'Connected' : 'Disconnected'}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="RabbitMQ Version">{rabbitmqVersion || 'N/A'}</Descriptions.Item>
          <Descriptions.Item label="Cluster Name">{clusterName || 'N/A'}</Descriptions.Item>
          <Descriptions.Item label="Management API">Proxied via Backend /api/v1</Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
};

export default Settings;
