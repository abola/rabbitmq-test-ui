import React, { useState } from 'react';
import { Layout, Menu, theme, Tag } from 'antd';
import {
  DashboardOutlined,
  SwapOutlined,
  InboxOutlined,
  LinkOutlined,
  MailOutlined,
  ApiOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useConnectionStore } from '../../stores/connectionStore';

const { Header, Sider, Content, Footer } = Layout;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/exchanges', icon: <SwapOutlined />, label: 'Exchanges' },
  { key: '/queues', icon: <InboxOutlined />, label: 'Queues' },
  { key: '/bindings', icon: <LinkOutlined />, label: 'Bindings' },
  { key: '/messages', icon: <MailOutlined />, label: 'Messages' },
  { key: '/plugins', icon: <ApiOutlined />, label: 'Plugins' },
  { key: '/settings', icon: <SettingOutlined />, label: 'Settings' },
];

const AppLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { connected, rabbitmqVersion, clusterName } = useConnectionStore();
  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken();

  const selectedKey = '/' + (location.pathname.split('/')[1] || '');

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed}>
        <div style={{ height: 32, margin: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ color: '#fff', fontWeight: 'bold', fontSize: collapsed ? 14 : 16 }}>
            {collapsed ? 'RMQ' : 'RabbitMQ UI'}
          </span>
        </div>
        <Menu
          theme="dark"
          selectedKeys={[selectedKey]}
          mode="inline"
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: colorBgContainer, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {clusterName && <span style={{ fontWeight: 500 }}>{clusterName}</span>}
            {rabbitmqVersion && <Tag color="blue">v{rabbitmqVersion}</Tag>}
          </div>
          <Tag color={connected ? 'green' : 'red'}>
            {connected ? 'Connected' : 'Disconnected'}
          </Tag>
        </Header>
        <Content style={{ margin: 16 }}>
          <div style={{ padding: 24, minHeight: 360, background: colorBgContainer, borderRadius: borderRadiusLG }}>
            <Outlet />
          </div>
        </Content>
        <Footer style={{ textAlign: 'center' }}>
          RabbitMQ Management UI
        </Footer>
      </Layout>
    </Layout>
  );
};

export default AppLayout;
