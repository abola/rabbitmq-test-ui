import React, { useState } from 'react';
import {
  Table, Button, Tag, Space, Popconfirm, message, Drawer, Form, Input, Select, Switch, Typography, Tooltip,
} from 'antd';
import { PlusOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useExchanges, useCreateExchange, useDeleteExchange } from '../../hooks/useExchanges';
import type { Exchange, ExchangeCreateParams } from '../../types';

const exchangeTypeColors: Record<string, string> = {
  direct: 'blue',
  topic: 'green',
  fanout: 'orange',
  headers: 'purple',
};

const Exchanges: React.FC = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form] = Form.useForm();
  const { data: exchanges, isLoading, refetch } = useExchanges();
  const createExchange = useCreateExchange();
  const deleteExchange = useDeleteExchange();

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      const { name, ...params } = values;
      await createExchange.mutateAsync({
        vhost: '/',
        name,
        params: params as ExchangeCreateParams,
      });
      message.success(`Exchange "${name}" created`);
      form.resetFields();
      setDrawerOpen(false);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return; // form validation
      message.error(`Failed to create exchange: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (exchange: Exchange) => {
    try {
      await deleteExchange.mutateAsync({ vhost: exchange.vhost, name: exchange.name });
      message.success(`Exchange "${exchange.name}" deleted`);
    } catch (err) {
      message.error(`Failed to delete: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a: Exchange, b: Exchange) => a.name.localeCompare(b.name),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => <Tag color={exchangeTypeColors[type] || 'default'}>{type}</Tag>,
      filters: [
        { text: 'direct', value: 'direct' },
        { text: 'topic', value: 'topic' },
        { text: 'fanout', value: 'fanout' },
        { text: 'headers', value: 'headers' },
      ],
      onFilter: (value: unknown, record: Exchange) => record.type === value,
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
      render: (v: boolean) => (v ? 'Yes' : 'No'),
    },
    {
      title: 'Auto Delete',
      dataIndex: 'auto_delete',
      key: 'auto_delete',
      render: (v: boolean) => (v ? 'Yes' : 'No'),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: unknown, record: Exchange) => (
        <Popconfirm
          title={`Delete exchange "${record.name}"?`}
          onConfirm={() => handleDelete(record)}
          okText="Delete"
          okType="danger"
        >
          <Tooltip title="Delete">
            <Button type="text" danger icon={<DeleteOutlined />} size="small" />
          </Tooltip>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>Exchanges</Typography.Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrawerOpen(true)}>
            Create Exchange
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={exchanges || []}
        loading={isLoading}
        rowKey={(r) => `${r.vhost}-${r.name}`}
        size="middle"
        pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `Total: ${t}` }}
      />

      <Drawer
        title="Create Exchange"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={480}
        extra={
          <Space>
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="primary" onClick={handleCreate} loading={createExchange.isPending}>
              Create
            </Button>
          </Space>
        }
      >
        <Form form={form} layout="vertical" initialValues={{ type: 'direct', durable: true, auto_delete: false, internal: false }}>
          <Form.Item name="name" label="Name" rules={[{ required: true, message: 'Exchange name is required' }, { pattern: /^[a-zA-Z0-9._-]+$/, message: 'Only letters, numbers, dots, hyphens, underscores' }]}>
            <Input placeholder="my-exchange" />
          </Form.Item>
          <Form.Item name="type" label="Type" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="direct">direct</Select.Option>
              <Select.Option value="topic">topic</Select.Option>
              <Select.Option value="fanout">fanout</Select.Option>
              <Select.Option value="headers">headers</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="durable" label="Durable" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="auto_delete" label="Auto Delete" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="internal" label="Internal" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
};

export default Exchanges;
