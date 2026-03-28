import React from 'react';
import {
  Table, Switch, Typography, Tag, message, Alert, Space, Button,
} from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pluginApi } from '../../api/plugins';
import type { Plugin } from '../../types';

const Plugins: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: plugins, isLoading, error, refetch } = useQuery({
    queryKey: ['plugins'],
    queryFn: pluginApi.list,
    refetchInterval: 30000,
  });

  const togglePlugin = useMutation({
    mutationFn: async ({ name, enable }: { name: string; enable: boolean }) => {
      if (enable) {
        await pluginApi.enable(name);
      } else {
        await pluginApi.disable(name);
      }
    },
    onSuccess: (_, variables) => {
      message.success(`Plugin "${variables.name}" ${variables.enable ? 'enabled' : 'disabled'}`);
      queryClient.invalidateQueries({ queryKey: ['plugins'] });
    },
    onError: (err, variables) => {
      message.error(`Failed to ${variables.enable ? 'enable' : 'disable'} plugin: ${err instanceof Error ? err.message : 'Unknown error'}`);
    },
  });

  const columns = [
    {
      title: 'Plugin',
      dataIndex: 'name',
      key: 'name',
      sorter: (a: Plugin, b: Plugin) => a.name.localeCompare(b.name),
    },
    {
      title: 'Version',
      dataIndex: 'version',
      key: 'version',
    },
    {
      title: 'Status',
      key: 'status',
      render: (_: unknown, record: Plugin) => (
        <Space>
          {record.enabled && <Tag color="blue">Enabled</Tag>}
          {record.running && <Tag color="green">Running</Tag>}
          {!record.enabled && !record.running && <Tag>Disabled</Tag>}
        </Space>
      ),
    },
    {
      title: 'Toggle',
      key: 'toggle',
      render: (_: unknown, record: Plugin) => (
        <Switch
          checked={record.enabled}
          loading={togglePlugin.isPending}
          onChange={(checked) => togglePlugin.mutate({ name: record.name, enable: checked })}
        />
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>Plugins</Typography.Title>
        <Button icon={<ReloadOutlined />} onClick={() => refetch()}>Refresh</Button>
      </div>

      <Alert
        type="warning"
        message="Plugin operations are executed via kubectl exec on the RabbitMQ pod. Changes may require a restart."
        style={{ marginBottom: 16 }}
        showIcon
      />

      {error && (
        <Alert type="error" message="Failed to load plugins" description={String(error)} style={{ marginBottom: 16 }} showIcon />
      )}

      <Table
        columns={columns}
        dataSource={plugins || []}
        loading={isLoading}
        rowKey="name"
        size="middle"
        pagination={false}
      />
    </div>
  );
};

export default Plugins;
