import React, { useState } from 'react';
import {
  Table, Button, Tag, Space, Popconfirm, message, Drawer, Form, Input, Switch, Typography, Badge, Card, Col, Row, Statistic, Tooltip,
} from 'antd';
import { PlusOutlined, DeleteOutlined, ReloadOutlined, ClearOutlined } from '@ant-design/icons';
import { useQueues, useCreateQueue, useDeleteQueue, usePurgeQueue } from '../../hooks/useQueues';
import type { Queue, QueueCreateParams } from '../../types';

const Queues: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form] = Form.useForm();
  const { data: queues, isLoading, refetch } = useQueues();
  const createQueue = useCreateQueue();
  const deleteQueue = useDeleteQueue();
  const purgeQueue = usePurgeQueue();

  const totalMessages = queues?.reduce((sum, q) => sum + (q.messages || 0), 0) || 0;
  const totalConsumers = queues?.reduce((sum, q) => sum + (q.consumers || 0), 0) || 0;

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const { name, ...params } = values;
      await createQueue.mutateAsync({
        vhost: '/',
        name,
        params: params as QueueCreateParams,
      });
      message.success(`Queue "${name}" created`);
      form.resetFields();
      setDrawerOpen(false);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return;
      message.error(`Failed to create queue: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (queue: Queue) => {
    try {
      await deleteQueue.mutateAsync({ vhost: queue.vhost, name: queue.name });
      message.success(`Queue "${queue.name}" deleted`);
    } catch (err) {
      message.error(`Failed to delete: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handlePurge = async (queue: Queue) => {
    try {
      await purgeQueue.mutateAsync({ vhost: queue.vhost, name: queue.name });
      message.success(`Queue "${queue.name}" purged`);
    } catch (err) {
      message.error(`Failed to purge: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a: Queue, b: Queue) => a.name.localeCompare(b.name),
    },
    {
      title: 'State',
      dataIndex: 'state',
      key: 'state',
      render: (state: string) => (
        <Badge status={state === 'running' ? 'success' : 'default'} text={state} />
      ),
    },
    {
      title: 'Ready',
      dataIndex: 'messages_ready',
      key: 'messages_ready',
      sorter: (a: Queue, b: Queue) => (a.messages_ready || 0) - (b.messages_ready || 0),
    },
    {
      title: 'Unacked',
      dataIndex: 'messages_unacknowledged',
      key: 'messages_unacknowledged',
      sorter: (a: Queue, b: Queue) => (a.messages_unacknowledged || 0) - (b.messages_unacknowledged || 0),
    },
    {
      title: 'Total',
      dataIndex: 'messages',
      key: 'messages',
      sorter: (a: Queue, b: Queue) => (a.messages || 0) - (b.messages || 0),
      defaultSortOrder: 'descend' as const,
    },
    {
      title: 'Consumers',
      dataIndex: 'consumers',
      key: 'consumers',
    },
    {
      title: 'Vhost',
      dataIndex: 'vhost',
      key: 'vhost',
    },
    {
      title: 'Durable',
      dataIndex: 'durable',
      key: 'durable',
      render: (v: boolean) => (v ? <Tag color="blue">Yes</Tag> : <Tag>No</Tag>),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: unknown, record: Queue) => (
        <Space>
          <Popconfirm
            title={`Purge all messages in "${record.name}"?`}
            onConfirm={() => handlePurge(record)}
            okText="Purge"
            okType="danger"
          >
            <Tooltip title="Purge">
              <Button type="text" icon={<ClearOutlined />} size="small" />
            </Tooltip>
          </Popconfirm>
          <Popconfirm
            title={`Delete queue "${record.name}"?`}
            onConfirm={() => handleDelete(record)}
            okText="Delete"
            okType="danger"
          >
            <Tooltip title="Delete">
              <Button type="text" danger icon={<DeleteOutlined />} size="small" />
            </Tooltip>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>Queues</Typography.Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrawerOpen(true)}>
            Create Queue
          </Button>
        </Space>
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Card size="small"><Statistic title="Total Queues" value={queues?.length || 0} /></Card>
        </Col>
        <Col span={8}>
          <Card size="small"><Statistic title="Total Messages" value={totalMessages} /></Card>
        </Col>
        <Col span={8}>
          <Card size="small"><Statistic title="Total Consumers" value={totalConsumers} /></Card>
        </Col>
      </Row>

      <Table
        columns={columns}
        dataSource={queues || []}
        loading={isLoading}
        rowKey={(r) => `${r.vhost}-${r.name}`}
        size="middle"
        pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `Total: ${t}` }}
      />

      <Drawer
        title="Create Queue"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={480}
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleCreate} loading={createQueue.isPending}>
              Create
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" initialValues={{ durable: true, auto_delete: false }}>
          <Form.Item name="name" label="Name" rules={[{ required: true, message: 'Queue name is required' }, { pattern: /^[a-zA-Z0-9._-]+$/, message: 'Only letters, numbers, dots, hyphens, underscores' }]}>
            <Input placeholder="my-queue" />
          </Form.Item>
          <Form.Item name="durable" label="Durable" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="auto_delete" label="Auto Delete" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
};

export default Queues;
