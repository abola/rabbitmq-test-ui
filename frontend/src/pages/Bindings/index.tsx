import React, { useState } from 'react';
import {
  Table, Button, Space, Popconfirm, message, Form, Input, Select, Typography, Card, Tooltip,
} from 'antd';
import { PlusOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { useBindings, useCreateBinding, useDeleteBinding } from '../../hooks/useBindings';
import { useExchanges } from '../../hooks/useExchanges';
import { useQueues } from '../../hooks/useQueues';
import type { Binding } from '../../types';

const Bindings: React.FC = () => {
  const [form] = Form.useForm();
  const [showForm, setShowForm] = useState(false);
  const { data: bindings, isLoading, refetch } = useBindings();
  const { data: exchanges } = useExchanges();
  const { data: queues } = useQueues();
  const createBinding = useCreateBinding();
  const deleteBinding = useDeleteBinding();

  const handleCreate = async () => {
    try {
      const values = await form.validateFields();
      await createBinding.mutateAsync({
        vhost: '/',
        exchange: values.source,
        queue: values.destination,
        params: { routing_key: values.routing_key || '' },
      });
      message.success('Binding created');
      form.resetFields();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) return;
      message.error(`Failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (binding: Binding) => {
    try {
      await deleteBinding.mutateAsync({
        vhost: binding.vhost,
        exchange: binding.source,
        queue: binding.destination,
        propsKey: binding.properties_key,
      });
      message.success('Binding deleted');
    } catch (err) {
      message.error(`Failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  // Filter out default bindings (empty source = default exchange binding)
  const filteredBindings = bindings?.filter((b) => b.source !== '') || [];

  const columns = [
    { title: 'Source', dataIndex: 'source', key: 'source', sorter: (a: Binding, b: Binding) => a.source.localeCompare(b.source) },
    { title: 'Destination', dataIndex: 'destination', key: 'destination' },
    { title: 'Type', dataIndex: 'destination_type', key: 'destination_type' },
    { title: 'Routing Key', dataIndex: 'routing_key', key: 'routing_key' },
    { title: 'Vhost', dataIndex: 'vhost', key: 'vhost' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: unknown, record: Binding) => (
        <Popconfirm title="Delete this binding?" onConfirm={() => handleDelete(record)} okText="Delete" okType="danger">
          <Tooltip title="Unbind">
            <Button type="text" danger icon={<DeleteOutlined />} size="small" />
          </Tooltip>
        </Popconfirm>
      ),
    },
  ];

  const exchangeOptions = exchanges
    ?.filter((e) => e.name !== '')
    .map((e) => ({ label: `${e.name} (${e.type})`, value: e.name })) || [];

  const queueOptions = queues?.map((q) => ({ label: q.name, value: q.name })) || [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Typography.Title level={3} style={{ margin: 0 }}>Bindings</Typography.Title>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => refetch()}>Refresh</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Hide Form' : 'New Binding'}
          </Button>
        </Space>
      </div>

      {showForm && (
        <Card size="small" style={{ marginBottom: 16 }} title="Create Binding">
          <Form form={form} layout="inline" style={{ gap: 8, flexWrap: 'wrap' }}>
            <Form.Item name="source" rules={[{ required: true, message: 'Required' }]} style={{ minWidth: 200 }}>
              <Select placeholder="Source Exchange" options={exchangeOptions} showSearch />
            </Form.Item>
            <Form.Item name="destination" rules={[{ required: true, message: 'Required' }]} style={{ minWidth: 200 }}>
              <Select placeholder="Destination Queue" options={queueOptions} showSearch />
            </Form.Item>
            <Form.Item name="routing_key" style={{ minWidth: 200 }}>
              <Input placeholder="Routing Key" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" onClick={handleCreate} loading={createBinding.isPending}>Bind</Button>
            </Form.Item>
          </Form>
        </Card>
      )}

      <Table
        columns={columns}
        dataSource={filteredBindings}
        loading={isLoading}
        rowKey={(r) => `${r.source}-${r.destination}-${r.routing_key}-${r.properties_key}`}
        size="middle"
        pagination={{ pageSize: 20, showSizeChanger: true, showTotal: (t) => `Total: ${t}` }}
      />
    </div>
  );
};

export default Bindings;
