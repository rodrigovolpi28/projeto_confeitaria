import React, { useState } from 'react';
import { Box, Drawer, List, ListItem, ListItemIcon, ListItemText, AppBar, Toolbar, Typography, IconButton } from '@mui/material';
import { Menu, Dashboard, Scale, MenuBook, Logout } from '@mui/icons-material';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';

const drawerWidth = 240;

const Layout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  const handleLogout = () => {
    localStorage.removeItem('bakeryCostToken');
    navigate('/login');
  };

  const menuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard' },
    { text: 'Ingredientes', icon: <Scale />, path: '/ingredients' },
    { text: 'Receitas', icon: <MenuBook />, path: '/recipes' },
  ];

  const drawer = (
    <div>
      <Toolbar>
        <Typography variant="h6" sx={{ fontWeight: '900', color: '#e91e63', whiteSpace: 'nowrap', fontSize: '1.2rem' }}>
          BakeryCost Pro
        </Typography>
      </Toolbar>
      <List>
        {menuItems.map((item) => (
          <ListItem 
            button 
            key={item.text} 
            onClick={() => { navigate(item.path); setMobileOpen(false); }}
            selected={location.pathname.startsWith(item.path)}
            sx={{
              '&.Mui-selected': { backgroundColor: '#fce4ec', color: '#c2185b', borderRight: '4px solid #e91e63' },
              '&.Mui-selected:hover': { backgroundColor: '#f8bbd0' },
            }}
          >
            <ListItemIcon sx={{ color: location.pathname.startsWith(item.path) ? '#c2185b' : 'inherit' }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.text} sx={{ fontWeight: location.pathname.startsWith(item.path) ? 'bold' : 'normal' }} />
          </ListItem>
        ))}
        <ListItem button onClick={handleLogout} sx={{ color: 'error.main', mt: 4 }}>
          <ListItemIcon sx={{ color: 'error.main' }}><Logout /></ListItemIcon>
          <ListItemText primary="Sair do Sistema" />
        </ListItem>
      </List>
    </div>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ width: { sm: `calc(100% - ${drawerWidth}px)` }, ml: { sm: `${drawerWidth}px` }, backgroundColor: '#fff', color: '#333', boxShadow: 'none', borderBottom: '1px solid #e0e0e0' }}>
        <Toolbar>
          <IconButton color="inherit" edge="start" onClick={handleDrawerToggle} sx={{ mr: 2, display: { sm: 'none' } }}>
            <Menu />
          </IconButton>
          <Typography variant="h6" noWrap component="div" fontWeight="bold">
            {menuItems.find(i => location.pathname.startsWith(i.path))?.text || 'BakeryCost Pro'}
          </Typography>
        </Toolbar>
      </AppBar>
      <Box component="nav" sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}>
        <Drawer variant="temporary" open={mobileOpen} onClose={handleDrawerToggle} ModalProps={{ keepMounted: true }} sx={{ display: { xs: 'block', sm: 'none' }, '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth } }}>
          {drawer}
        </Drawer>
        <Drawer variant="permanent" sx={{ display: { xs: 'none', sm: 'block' }, '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, backgroundColor: '#fafafa', borderRight: '1px solid #e0e0e0' } }} open>
          {drawer}
        </Drawer>
      </Box>
      <Box component="main" sx={{ flexGrow: 1, p: 4, width: { sm: `calc(100% - ${drawerWidth}px)` }, minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
};
export default Layout;
