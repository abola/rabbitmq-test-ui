import React, { useState } from 'react';
import {
  Typography, Card, Form, Input, Select, Button, InputNumber, Radio, Space, message, Table, Tag, Collapse,
} from 'antd';
import { SendOutlined, DownloadOutlined } from '@ant-design/icons';
import { useExchanges } from '../../hooks/useExchanges';
import { useQueues } from '../../hooks/useQueues';
import { messageApi } from '../../api/messages';
import type { ConsumedMessage } from '../../types';

const Messages: React.FC = () => {
  const [publishForm] = Form.useForm();
  const [consumeForm] = Form.useForm();
  const [publishing, setPublishing] = useState(false);
  const [consuming, setConsuming] = useState(false);
  const [consumedMessages, setConsumedMessages] = useState<ConsumedMessage[]>([]);
  const { data: exchanges } = useExchanges();
  const { data: queues } = useQueues();

  const handlePublish = async () => {
    try {
      const values = await publishForm.validateFields();
      setPublishing(true);
      const result = await messageApi.publish('/', values.exchange, {
        routing_key: values.routing_key || '',
        payload: values.payload || '',
        payload_encoding: 'string',
        properties: {
          content_type: values.content_type || 'application/json',
          delivery_mode: values.delivery_mode || 2,
        },
      });
      message.success(result.routed ? 'Message published and routed' : 'Message published but not routed');
    } catch (err) {
      message.error(`Publish failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setPublishing(false);
    }
  };

  const handleConsume = async () => {
    try {
      const values = await consumeForm.validateFields();
      setConsuming(true);
      const msgs = await messageApi.consume('/', values.queue, {
        count: values.count || 1,
        ackmode: values.ackmode || 'ack_requeue_true',
        encoding: 'auto',
      });
      setConsumedMessages(msgs);
      if (msgs.length === 0) {
        message.info('No messages in queue');
      } else {
        message.success(`Got ${msgs.length} message(s)`);
      }
    } catch (err) {
      message.error(`Consume failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setConsuming(false);
    }
  };

  const exchangeOptions = exchanges?.filter((e) => e.name !== '').map((e) => ({ label: `${e.name} (${e.type})`, value: e.name })) || [];
  const queueOptions = queues?.map((q) => ({ label: `${q.name} (${q.messages} msgs)`, value: q.name })) || [];

  const msgColumns = [
    { title: '#', key: 'index', render: (_: unknown, __: unknown, i: number) => i + 1, width: 50 },
    { title: 'Exchange', dataIndex: 'exchange', key: 'exchange' },
    { title: 'Routing Key', dataIndex: 'routing_key', key: 'routing_key' },
    {
      title: 'Redelivered',
      dataIndex: 'redelivered',
      key: 'redelivered',
      render: (v: boolean) => v ? <Tag color="orange">Yes</Tag> : <Tag color="green">No</Tag>,
    },
    {
      title: 'Payload',
      dataIndex: 'payload',
      key: 'payload',
      render: (payload: string) => (
        <pre style={{ maxWidth: 400, maxHeight: 100, overflow: 'auto', margin: 0, fontSize: 12 }}>
          {payload}
        </pre>
      ),
    },
  ];

  return (
    <div>
      <Typography.Title level={3}>Messages</Typography.Title>

      <Space direction="vertical" style={{ width: '100%' }} size="large">
        <Card title="Publish Message" size="small">
          <Form form={publishForm} layout="vertical">
            <Space style={{ width: '100%', flexWrap: 'wrap' }} align="start">
              <Form.Item name="exchange" label="Exchange" rules={[{ required: true }]} style={{ minWidth: 250 }}>
                <Select placeholder="Select exchange" options={exchangeOptions} showSearch />
              </Form.Item>
              <Form.Item name="routing_key" label="Routing Key" style={{ minWidth: 200 }}>
                <Input placeholder="routing.key" />
              </Form.Item>
              <Form.Item name="content_type" label="Content Type" initialValue="application/json" style={{ minWidth: 180 }}>
                <Select>
                  <Select.Option value="application/json">application/json</Select.Option>
                  <Select.Option value="text/plain">text/plain</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item name="delivery_mode" label="Delivery Mode" initialValue={2}>
                <Radio.Group>
                  <Radio value={1}>Non-persistent</Radio>
                  <Radio value={2}>Persistent</Radio>
                </Radio.Group>
              </Form.Item>
            </Space>
            <Form.Item name="payload" label="Payload">
              <Input.TextArea rows={6} placeholder='{"key": "value"}' style={{ fontFamily: 'monospace' }} />
            </Form.Item>
            <Button type="primary" icon={<SendOutlined />} onClick={handlePublish} loading={publishing}>
              Publish
            </Button>
          </Form>
        </Card>

        <Card title="Get Messages" size="small">
          <Form form={consumeForm} layout="inline" style={{ marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
            <Form.Item name="queue" rules={[{ required: true }]} style={{ minWidth: 250 }}>
              <Select placeholder="Select queue" options={queueOptions} showSearch />
            </Form.Item>
            <Form.Item name="count" initialValue={1}>
              <InputNumber min={1} max={1000} placeholder="Count" />
            </Form.Item>
            <Form.Item name="ackmode" initialValue="ack_requeue_true">
              <Select style={{ width: 200 }}>
                <Select.Option value="ack_requeue_true">Nack / Requeue</Select.Option>
                <Select.Option value="ack_requeue_false">Ack</Select.Option>
                <Select.Option value="reject_requeue_true">Reject / Requeue</Select.Option>
                <Select.Option value="reject_requeue_false">Reject</Select.Option>
              </Select>
            </Form.Item>
            <Form.Item>
              <Button type="primary" icon={<DownloadOutlined />} onClick={handleConsume} loading={consuming}>
                Get Messages
              </Button>
            </Form.Item>
          </Form>

          {consumedMessages.length > 0 && (
            <Table
              columns={msgColumns}
              dataSource={consumedMessages}
              rowKey={(_, i) => String(i)}
              size="small"
              pagination={false}
              expandable={{
                expandedRowRender: (record) => (
                  <Collapse items={[{
                    key: '1',
                    label: 'Properties',
                    children: <pre style={{ fontSize: 12 }}>{JSON.stringify(record.properties, null, 2)}</pre>
                  }]} />
                ),
              }}
            />
          )}
        </Card>
      </Space>
    </div>
  );
};

export default Messages;
