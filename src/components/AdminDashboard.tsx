'use client';

import React, { useState, useMemo } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  Switch,
  FormControlLabel,
  Select,
  MenuItem,
  Snackbar,
  Alert,
  Chip,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Grid,
  Avatar,
  InputAdornment,
  LinearProgress,
  Checkbox,
  Divider,
} from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import AddIcon from '@mui/icons-material/Add';
import LogoutIcon from '@mui/icons-material/Logout';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SearchIcon from '@mui/icons-material/Search';
import MenuIcon from '@mui/icons-material/Menu';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DownloadIcon from '@mui/icons-material/Download';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const DRAWER_WIDTH = 250;

export default function AdminDashboard({
  user,
  initialConfig,
  initialProducts,
  initialPages,
  initialOrders,
  initialSurveys,
}: {
  user: { name: string; email: string };
  initialConfig: any;
  initialProducts: any[];
  initialPages: any[];
  initialOrders: any[];
  initialSurveys: any[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [orderFilter, setOrderFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderPage, setOrderPage] = useState(0);
  const [orderRowsPerPage, setOrderRowsPerPage] = useState(10);
  const [prodPage, setProdPage] = useState(0);
  const [prodRowsPerPage, setProdRowsPerPage] = useState(10);
  const [surveyFilter, setSurveyFilter] = useState('all');

  const [products, setProducts] = useState(initialProducts);
  const [pages, setPages] = useState(initialPages);
  const [config, setConfig] = useState(initialConfig);
  const [orders, setOrders] = useState(initialOrders);
  const [surveys, setSurveys] = useState(initialSurveys);
  const [toast, setToast] = useState<string | null>(null);

  const [prodDialog, setProdDialog] = useState(false);
  const [editingProd, setEditingProd] = useState<any>(null);
  const [pageDialog, setPageDialog] = useState(false);
  const [editingPage, setEditingPage] = useState<any>(null);
  const [orderDetail, setOrderDetail] = useState<any>(null);
  const [zoomReceipt, setZoomReceipt] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.refresh();
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = catFilter === 'all' || p.category === catFilter;
      const matchQ =
        !q || p.nameId.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, search, catFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = orderFilter === 'all' || o.status === orderFilter;
      const matchQ =
        !q ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.address.toLowerCase().includes(q) ||
        `#eqp-${o.id}`.includes(q) ||
        String(o.id).includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, orderFilter, orderSearch]);

  const filteredSurveys = useMemo(
    () => (surveyFilter === 'all' ? surveys : surveys.filter((s) => s.status === surveyFilter)),
    [surveys, surveyFilter]
  );

  const categoryStats = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [products]);

  const totalRevenue = useMemo(() => orders.reduce((s, o) => s + (o.totalAmount || 0), 0), [orders]);
  const activeCount = useMemo(() => products.filter((p) => p.isActive).length, [products]);

  const openNewProduct = () => {
    setEditingProd({
      slug: '',
      category: 'cctv',
      nameId: '',
      nameEn: '',
      descId: '',
      descEn: '',
      price: '',
      image: '/img/p/53.jpg',
      specsJson: '',
      isActive: true,
      sortOrder: 0,
    });
    setProdDialog(true);
  };

  const saveProduct = async () => {
    const isEdit = Boolean(editingProd.id);
    const url = isEdit ? `/api/products/${editingProd.id}` : '/api/products';
    const method = isEdit ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingProd),
    });
    if (res.ok) {
      const saved = await res.json();
      if (isEdit) {
        setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      } else {
        setProducts((prev) => [...prev, saved]);
      }
      setProdDialog(false);
      setToast('Produk berhasil disimpan');
    } else {
      setToast('Gagal menyimpan produk');
    }
  };

  const toggleProductActive = async (p: any) => {
    const res = await fetch(`/api/products/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...p, isActive: !p.isActive }),
    });
    if (res.ok) {
      const saved = await res.json();
      setProducts((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
      setToast(`${saved.nameId} ${saved.isActive ? 'diaktifkan' : 'dinonaktifkan'}`);
    }
  };

  const deleteProduct = async (id: number) => {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      setConfirmDeleteId(null);
      setToast('Produk dihapus');
    }
  };

  const bulkToggleActive = async (active: boolean) => {
    for (const id of selectedIds) {
      const p = products.find((x) => x.id === id);
      if (!p) continue;
      await fetch(`/api/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...p, isActive: active }),
      });
    }
    setProducts((prev) => prev.map((p) => (selectedIds.includes(p.id) ? { ...p, isActive: active } : p)));
    setSelectedIds([]);
    setToast(`${selectedIds.length} produk ${active ? 'diaktifkan' : 'dinonaktifkan'}`);
  };

  const exportCSV = (rows: any[], filename: string) => {
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const waUrl = (phone: string) => {
    const clean = phone.replace(/\D/g, '').replace(/^0/, '62');
    return `https://wa.me/${clean}`;
  };

  const savePage = async () => {
    const res = await fetch('/api/pages', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingPage),
    });
    if (res.ok) {
      const saved = await res.json();
      setPages((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      setPageDialog(false);
      setToast('Konten halaman diperbarui');
    }
  };

  const saveConfig = async () => {
    const res = await fetch('/api/store', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (res.ok) {
      setToast('Pengaturan toko disimpan');
    }
  };

  const updateOrderStatus = async (id: number, status: string) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
      setToast('Status pesanan diperbarui');
    }
  };

  const updateSurveyStatus = async (id: number, status: string) => {
    const res = await fetch('/api/survey', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setSurveys((prev) => prev.map((s) => (s.id === id ? { ...s, status } : s)));
      setToast('Status survei diperbarui');
    }
  };

  const navItems = [
    { label: 'Ringkasan', icon: <DashboardOutlinedIcon fontSize="small" /> },
    { label: 'Produk', count: products.length, icon: <Inventory2OutlinedIcon fontSize="small" /> },
    { label: 'Pesanan', count: orders.length, icon: <ShoppingBagOutlinedIcon fontSize="small" /> },
    { label: 'Survei', count: surveys.length, icon: <AssignmentOutlinedIcon fontSize="small" /> },
    { label: 'Halaman', count: pages.length, icon: <ArticleOutlinedIcon fontSize="small" /> },
    { label: 'Pengaturan', icon: <SettingsOutlinedIcon fontSize="small" /> },
  ];

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', p: 2 }}>
      <Box sx={{ px: 1.5, py: 2, mb: 1 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '0.04em', color: 'primary.main' }}>
          EQUIPARK
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Backoffice Management
        </Typography>
      </Box>
      <List sx={{ flexGrow: 1 }}>
        {navItems.map((item, idx) => (
          <ListItemButton
            key={item.label}
            selected={tab === idx}
            onClick={() => {
              setTab(idx);
              setMobileOpen(false);
            }}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              '&.Mui-selected': {
                bgcolor: 'rgba(56, 189, 248, 0.14)',
                color: 'primary.main',
                '& .MuiListItemIcon-root': { color: 'primary.main' },
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} slotProps={{ primary: { sx: { fontSize: 14, fontWeight: tab === idx ? 600 : 500 } } }} />
            {item.count !== undefined && (
              <Chip label={item.count} size="small" sx={{ height: 20, fontSize: 11, bgcolor: 'rgba(255,255,255,0.06)' }} />
            )}
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', color: '#0B111A', fontSize: 14, fontWeight: 700 }}>
            {user.name.charAt(0)}
          </Avatar>
          <Box sx={{ overflow: 'hidden' }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
              {user.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {user.email}
            </Typography>
          </Box>
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#0B111A' }}>
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, bgcolor: '#111926', borderRight: '1px solid rgba(255,255,255,0.06)' },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, bgcolor: '#111926', borderRight: '1px solid rgba(255,255,255,0.06)' },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            bgcolor: 'rgba(11, 17, 26, 0.8)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          <Toolbar>
            <IconButton edge="start" onClick={() => setMobileOpen(true)} sx={{ mr: 2, display: { md: 'none' } }}>
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700, fontSize: 18 }}>
              {navItems[tab]?.label}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button
                component={Link}
                href="/"
                endIcon={<OpenInNewIcon fontSize="small" />}
                size="small"
                variant="outlined"
                sx={{ borderRadius: 2, textTransform: 'none', borderColor: 'rgba(255,255,255,0.16)' }}
              >
                Lihat Toko
              </Button>
              <Button
                onClick={handleLogout}
                startIcon={<LogoutIcon fontSize="small" />}
                color="error"
                size="small"
                sx={{ borderRadius: 2, textTransform: 'none' }}
              >
                Keluar
              </Button>
            </Stack>
          </Toolbar>
        </AppBar>

        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, width: '100%', mx: 'auto' }}>
          {/* KPI Summary Cards */}
          <Grid container spacing={2.5} sx={{ mb: 4 }}>
            {[
              { title: 'Produk Aktif', value: `${activeCount} / ${products.length}`, sub: 'Tampil di storefront', color: '#38BDF8', icon: <Inventory2OutlinedIcon /> },
              { title: 'Total Pesanan', value: orders.length, sub: `${orders.filter((o) => o.status === 'pending').length} menunggu proses`, color: '#34D399', icon: <ShoppingBagOutlinedIcon /> },
              { title: 'Permintaan Survei', value: surveys.length, sub: `${surveys.filter((s) => s.status === 'pending').length} perlu dijadwalkan`, color: '#FBBF24', icon: <AssignmentOutlinedIcon /> },
              { title: 'Total Nilai Pesanan', value: `Rp ${totalRevenue.toLocaleString('id-ID')}`, sub: 'Akumulasi order', color: '#A78BFA', icon: <DashboardOutlinedIcon /> },
            ].map((stat) => (
              <Grid size={{ xs: 12, sm: 6, md: 3 }} key={stat.title}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    borderRadius: 3,
                    background: `linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))`,
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderTop: `2px solid ${stat.color}`,
                    transition: 'transform 0.2s, border-color 0.2s',
                    '&:hover': { transform: 'translateY(-2px)', borderColor: stat.color },
                  }}
                >
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.6 }}>
                      {stat.title}
                    </Typography>
                    <Box sx={{ p: 0.8, borderRadius: 2, bgcolor: `${stat.color}20`, color: stat.color, display: 'grid', placeItems: 'center' }}>
                      {stat.icon}
                    </Box>
                  </Stack>
                  <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5, letterSpacing: '-0.02em' }}>
                    {stat.value}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {stat.sub}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Tab 0: Overview */}
          {tab === 0 && (
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, md: 5 }}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.24)', height: '100%' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                    Distribusi Kategori Produk
                  </Typography>
                  <Stack spacing={2}>
                    {categoryStats.map(([cat, count]) => (
                      <Box key={cat}>
                        <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ textTransform: 'capitalize' }}>{cat}</Typography>
                          <Typography variant="body2" color="text.secondary">{count} produk</Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={(count / Math.max(1, products.length)) * 100}
                          sx={{ height: 6, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.06)' }}
                        />
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, md: 7 }}>
                <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.24)', height: '100%' }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                    Pesanan Terbaru
                  </Typography>
                  {orders.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">Belum ada pesanan masuk.</Typography>
                  ) : (
                    <Stack divider={<Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />} spacing={1.5}>
                      {orders.slice(0, 5).map((o) => (
                        <Stack key={o.id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{o.customerName}</Typography>
                            <Typography variant="caption" color="text.secondary">{o.customerPhone}</Typography>
                          </Box>
                          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>Rp {o.totalAmount.toLocaleString('id-ID')}</Typography>
                            <Chip label={o.status} size="small" />
                          </Stack>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Paper>
              </Grid>
            </Grid>
          )}

          {/* Tab 1: Products */}
          {tab === 1 && (
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.24)' }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 3 }}>
                <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1 }}>
                  <TextField
                    size="small"
                    placeholder="Cari produk..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={{ width: { xs: '100%', sm: 240 } }}
                  />
                  <Select size="small" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                    <MenuItem value="all">Semua Kategori</MenuItem>
                    <MenuItem value="cctv">CCTV</MenuItem>
                    <MenuItem value="smarthome">Smart Home</MenuItem>
                    <MenuItem value="access-control">Access Control</MenuItem>
                    <MenuItem value="kanopi">Kanopi</MenuItem>
                  </Select>
                </Stack>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={() => exportCSV(filteredProducts, 'equipark-products.csv')}
                    sx={{ borderRadius: 2, textTransform: 'none' }}
                  >
                    Export CSV
                  </Button>
                  <Button variant="contained" startIcon={<AddIcon />} onClick={openNewProduct} sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
                    Tambah Produk
                  </Button>
                </Stack>
              </Stack>
              {selectedIds.length > 0 && (
                <Stack direction="row" spacing={1.5} sx={{ mb: 2, p: 1.5, borderRadius: 2, bgcolor: 'rgba(56, 189, 248, 0.1)', alignItems: 'center' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedIds.length} dipilih</Typography>
                  <Button size="small" variant="outlined" onClick={() => bulkToggleActive(true)}>Aktifkan</Button>
                  <Button size="small" variant="outlined" color="warning" onClick={() => bulkToggleActive(false)}>Nonaktifkan</Button>
                  <Button size="small" onClick={() => setSelectedIds([])}>Batal</Button>
                </Stack>
              )}
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ '& th': { color: 'text.secondary', fontWeight: 600, borderColor: 'rgba(255,255,255,0.06)' } }}>
                      <TableCell padding="checkbox">
                        <Checkbox
                          size="small"
                          checked={filteredProducts.length > 0 && selectedIds.length === filteredProducts.length}
                          onChange={(e) => setSelectedIds(e.target.checked ? filteredProducts.map((p) => p.id) : [])}
                        />
                      </TableCell>
                      <TableCell>Produk</TableCell>
                      <TableCell>Kategori</TableCell>
                      <TableCell>Harga</TableCell>
                      <TableCell>Aktif</TableCell>
                      <TableCell align="right">Aksi</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody sx={{ '& td': { borderColor: 'rgba(255,255,255,0.06)', py: 1.2 } }}>
                    {filteredProducts.slice(prodPage * prodRowsPerPage, prodPage * prodRowsPerPage + prodRowsPerPage).map((p) => (
                      <TableRow key={p.id} hover selected={selectedIds.includes(p.id)}>
                        <TableCell padding="checkbox">
                          <Checkbox
                            size="small"
                            checked={selectedIds.includes(p.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) => (e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)))
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                            <Avatar src={p.image} variant="rounded" sx={{ width: 36, height: 36 }} />
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>{p.nameId}</Typography>
                              <Typography variant="caption" color="text.secondary">{p.slug}</Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Chip label={p.category} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.06)' }} />
                        </TableCell>
                        <TableCell>{p.price ? `Rp ${p.price.toLocaleString('id-ID')}` : 'Minta harga'}</TableCell>
                        <TableCell>
                          <Switch size="small" checked={p.isActive} onChange={() => toggleProductActive(p)} />
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            size="small"
                            title="Duplikat"
                            onClick={() => {
                              const { id: _id, ...rest } = p;
                              setEditingProd({ ...rest, slug: `${p.slug}-copy`, price: p.price ?? '' });
                              setProdDialog(true);
                            }}
                          >
                            <ContentCopyIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" onClick={() => { setEditingProd({ ...p, price: p.price ?? '' }); setProdDialog(true); }}>
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" color="error" onClick={() => setConfirmDeleteId(p.id)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
              <TablePagination
                component="div"
                count={filteredOrders.length}
                page={orderPage}
                onPageChange={(_, p) => setOrderPage(p)}
                rowsPerPage={orderRowsPerPage}
                onRowsPerPageChange={(e) => { setOrderRowsPerPage(parseInt(e.target.value, 10)); setOrderPage(0); }}
                rowsPerPageOptions={[10, 25, 50]}
              />
            </Paper>
          )}

          {/* Tab 2: Orders */}
          {tab === 2 && (
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.24)' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Daftar Pesanan</Typography>
                <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1 }}>
                  <TextField
                    size="small"
                    placeholder="Cari nama, telepon, kode..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      },
                    }}
                    sx={{ width: { xs: '100%', sm: 240 } }}
                  />
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<DownloadIcon />}
                    onClick={() => exportCSV(filteredOrders, 'equipark-orders.csv')}
                    sx={{ borderRadius: 2, textTransform: 'none' }}
                  >
                    Export CSV
                  </Button>
                  <Select size="small" value={orderFilter} onChange={(e) => setOrderFilter(e.target.value)}>
                    <MenuItem value="all">Semua Status</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="paid">Paid</MenuItem>
                    <MenuItem value="shipped">Shipped</MenuItem>
                    <MenuItem value="completed">Completed</MenuItem>
                  </Select>
                </Stack>
              </Stack>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ '& th': { color: 'text.secondary', fontWeight: 600, borderColor: 'rgba(255,255,255,0.06)' } }}>
                      <TableCell width={50}>No.</TableCell>
                      <TableCell>Kode</TableCell>
                      <TableCell>Pelanggan</TableCell>
                      <TableCell>Alamat</TableCell>
                      <TableCell>Pembayaran</TableCell>
                      <TableCell>Total</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Aksi</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody sx={{ '& td': { borderColor: 'rgba(255,255,255,0.06)', py: 1.5 } }}>
                    {filteredOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                          Belum ada pesanan.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredOrders
                        .slice(orderPage * orderRowsPerPage, orderPage * orderRowsPerPage + orderRowsPerPage)
                        .map((o, idx) => (
                        <TableRow key={o.id} hover>
                          <TableCell>{orderPage * orderRowsPerPage + idx + 1}</TableCell>
                          <TableCell>
                            <Chip label={`#EQP-${o.id}`} size="small" color="primary" variant="outlined" sx={{ fontWeight: 700 }} />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{o.customerName}</Typography>
                            <Typography variant="caption" color="text.secondary">{o.customerPhone}</Typography>
                          </TableCell>
                          <TableCell sx={{ maxWidth: 240 }}>
                            <Typography variant="body2" noWrap>{o.address}</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip label={o.paymentMethod || 'manual_transfer'} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.06)' }} />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>Rp {o.totalAmount.toLocaleString('id-ID')}</TableCell>
                          <TableCell>
                            <Select size="small" value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)}>
                              <MenuItem value="pending">Pending</MenuItem>
                              <MenuItem value="paid">Paid</MenuItem>
                              <MenuItem value="shipped">Shipped</MenuItem>
                              <MenuItem value="completed">Completed</MenuItem>
                            </Select>
                          </TableCell>
                          <TableCell align="right">
                            <IconButton size="small" color="success" component="a" href={waUrl(o.customerPhone)} target="_blank" title="Hubungi WhatsApp">
                              <WhatsAppIcon fontSize="small" />
                            </IconButton>
                            <IconButton size="small" onClick={() => setOrderDetail(o)} title="Lihat Detail">
                              <VisibilityOutlinedIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Box>
              <TablePagination
                component="div"
                count={filteredOrders.length}
                page={orderPage}
                onPageChange={(_, p) => setOrderPage(p)}
                rowsPerPage={orderRowsPerPage}
                onRowsPerPageChange={(e) => { setOrderRowsPerPage(parseInt(e.target.value, 10)); setOrderPage(0); }}
                rowsPerPageOptions={[10, 25, 50]}
              />
            </Paper>
          )}

          {/* Tab 3: Surveys */}
          {tab === 3 && (
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.24)' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Permintaan Survei</Typography>
                <Select size="small" value={surveyFilter} onChange={(e) => setSurveyFilter(e.target.value)}>
                  <MenuItem value="all">Semua Status</MenuItem>
                  <MenuItem value="pending">Pending</MenuItem>
                  <MenuItem value="scheduled">Scheduled</MenuItem>
                  <MenuItem value="done">Done</MenuItem>
                </Select>
              </Stack>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ '& th': { color: 'text.secondary', fontWeight: 600, borderColor: 'rgba(255,255,255,0.06)' } }}>
                    <TableCell>Nama</TableCell>
                    <TableCell>Telepon</TableCell>
                    <TableCell>Alamat</TableCell>
                    <TableCell>Catatan</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody sx={{ '& td': { borderColor: 'rgba(255,255,255,0.06)', py: 1.5 } }}>
                  {filteredSurveys.map((s) => (
                    <TableRow key={s.id} hover>
                      <TableCell>{s.name}</TableCell>
                      <TableCell>{s.phone}</TableCell>
                      <TableCell>{s.address}</TableCell>
                      <TableCell>{s.notes}</TableCell>
                      <TableCell>
                        <Select size="small" value={s.status} onChange={(e) => updateSurveyStatus(s.id, e.target.value)}>
                          <MenuItem value="pending">Pending</MenuItem>
                          <MenuItem value="scheduled">Scheduled</MenuItem>
                          <MenuItem value="done">Done</MenuItem>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          )}

          {/* Tab 4: Pages */}
          {tab === 4 && (
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.24)' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ '& th': { color: 'text.secondary', fontWeight: 600, borderColor: 'rgba(255,255,255,0.06)' } }}>
                    <TableCell>Slug</TableCell>
                    <TableCell>Judul (ID)</TableCell>
                    <TableCell>Judul (EN)</TableCell>
                    <TableCell align="right">Aksi</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody sx={{ '& td': { borderColor: 'rgba(255,255,255,0.06)', py: 1.5 } }}>
                  {pages.map((pg) => (
                    <TableRow key={pg.id} hover>
                      <TableCell><Chip label={pg.slug} size="small" /></TableCell>
                      <TableCell>{pg.titleId}</TableCell>
                      <TableCell>{pg.titleEn}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" onClick={() => { setEditingPage({ ...pg }); setPageDialog(true); }}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          )}

          {/* Tab 5: Store Config */}
          {tab === 5 && config && (
            <Paper elevation={0} sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(145deg, rgba(17, 25, 38, 0.95), rgba(15, 23, 42, 0.85))', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.24)' }}>
              <Stack spacing={2.5} sx={{ maxWidth: 640 }}>
                <TextField label="Perusahaan" value={config.company} onChange={(e) => setConfig({ ...config, company: e.target.value })} />
                <TextField label="Email" value={config.email} onChange={(e) => setConfig({ ...config, email: e.target.value })} />
                <TextField label="Alamat" multiline rows={2} value={config.address} onChange={(e) => setConfig({ ...config, address: e.target.value })} />
                <Stack direction="row" spacing={2}>
                  <TextField label="Kirim Min (hari)" type="number" value={config.shipDaysMin} onChange={(e) => setConfig({ ...config, shipDaysMin: e.target.value })} fullWidth />
                  <TextField label="Kirim Max (hari)" type="number" value={config.shipDaysMax} onChange={(e) => setConfig({ ...config, shipDaysMax: e.target.value })} fullWidth />
                  <TextField label="Retur (hari)" type="number" value={config.returnDays} onChange={(e) => setConfig({ ...config, returnDays: e.target.value })} fullWidth />
                  <TextField label="Garansi (hari)" type="number" value={config.warrantyDays} onChange={(e) => setConfig({ ...config, warrantyDays: e.target.value })} fullWidth />
                </Stack>
                <TextField label="Checkout URL" value={config.checkoutUrl} onChange={(e) => setConfig({ ...config, checkoutUrl: e.target.value })} />
                <TextField label="AI Endpoint" value={config.aiEndpoint} onChange={(e) => setConfig({ ...config, aiEndpoint: e.target.value })} />
                <Button variant="contained" onClick={saveConfig} sx={{ alignSelf: 'flex-start', borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
                  Simpan Pengaturan
                </Button>
              </Stack>
            </Paper>
          )}
        </Box>
      </Box>

      {/* Confirm Delete Dialog */}
      <Dialog open={confirmDeleteId !== null} onClose={() => setConfirmDeleteId(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Hapus Produk?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Produk yang dihapus tidak dapat dikembalikan. Lanjutkan?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDeleteId(null)}>Batal</Button>
          <Button color="error" variant="contained" onClick={() => confirmDeleteId && deleteProduct(confirmDeleteId)}>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>

      {/* Order Detail Dialog */}
      <Dialog open={Boolean(orderDetail)} onClose={() => setOrderDetail(null)} fullWidth maxWidth="sm">
        <DialogTitle>Detail Pesanan #EQP-{orderDetail?.id}</DialogTitle>
        <DialogContent>
          {orderDetail && (
            <Stack spacing={1.5} sx={{ mt: 1 }}>
              <Typography variant="body2"><strong>Pelanggan:</strong> {orderDetail.customerName}</Typography>
              <Typography variant="body2"><strong>Telepon:</strong> {orderDetail.customerPhone}</Typography>
              <Typography variant="body2"><strong>Alamat:</strong> {orderDetail.address}</Typography>
              <Typography variant="body2"><strong>Metode Pembayaran:</strong> {orderDetail.paymentMethod || 'manual_transfer'}</Typography>
              {orderDetail.receiptImage && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Bukti Transfer:</Typography>
                  <img
                    src={orderDetail.receiptImage}
                    alt="Bukti Transfer"
                    onClick={() => setZoomReceipt(orderDetail.receiptImage)}
                    title="Klik untuk memperbesar"
                    style={{ maxWidth: '100%', maxHeight: 280, borderRadius: 8, objectFit: 'contain', cursor: 'zoom-in' }}
                  />
                </Box>
              )}
              <Divider />
              <Typography variant="subtitle2">Item Pesanan:</Typography>
              {(() => {
                try {
                  const items = JSON.parse(orderDetail.itemsJson);
                  return items.map((it: any, idx: number) => (
                    <Stack key={idx} direction="row" sx={{ justifyContent: 'space-between' }}>
                      <Typography variant="body2">{it.qty} × {it.name}</Typography>
                      <Typography variant="body2">Rp {(it.unitPrice * it.qty).toLocaleString('id-ID')}</Typography>
                    </Stack>
                  ));
                } catch {
                  return null;
                }
              })()}
              <Divider />
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Total</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Rp {orderDetail.totalAmount.toLocaleString('id-ID')}</Typography>
              </Stack>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOrderDetail(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      {/* Zoom Receipt Dialog */}
      <Dialog open={Boolean(zoomReceipt)} onClose={() => setZoomReceipt(null)} maxWidth="lg">
        <DialogContent sx={{ p: 1, bgcolor: '#0B111A', textAlign: 'center' }}>
          {zoomReceipt && (
            <img src={zoomReceipt} alt="Bukti Transfer Zoom" style={{ maxWidth: '90vw', maxHeight: '85vh', objectFit: 'contain', borderRadius: 8 }} />
          )}
        </DialogContent>
        <DialogActions sx={{ bgcolor: '#0B111A' }}>
          <Button onClick={() => setZoomReceipt(null)}>Tutup</Button>
        </DialogActions>
      </Dialog>

      {/* Product Dialog */}
      <Dialog open={prodDialog} onClose={() => setProdDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>{editingProd?.id ? 'Edit Produk' : 'Tambah Produk'}</DialogTitle>
        <DialogContent>
          {editingProd && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField label="Slug" value={editingProd.slug} onChange={(e) => setEditingProd({ ...editingProd, slug: e.target.value })} required />
              <Select value={editingProd.category} onChange={(e) => setEditingProd({ ...editingProd, category: e.target.value })}>
                <MenuItem value="cctv">CCTV</MenuItem>
                <MenuItem value="smarthome">Smart Home</MenuItem>
                <MenuItem value="access-control">Access Control</MenuItem>
                <MenuItem value="kanopi">Kanopi</MenuItem>
              </Select>
              <TextField label="Nama (ID)" value={editingProd.nameId} onChange={(e) => setEditingProd({ ...editingProd, nameId: e.target.value })} required />
              <TextField label="Nama (EN)" value={editingProd.nameEn} onChange={(e) => setEditingProd({ ...editingProd, nameEn: e.target.value })} />
              <TextField label="Deskripsi (ID)" multiline rows={2} value={editingProd.descId} onChange={(e) => setEditingProd({ ...editingProd, descId: e.target.value })} />
              <TextField label="Deskripsi (EN)" multiline rows={2} value={editingProd.descEn} onChange={(e) => setEditingProd({ ...editingProd, descEn: e.target.value })} />
              <TextField label="Harga (kosongkan untuk Minta harga)" type="number" value={editingProd.price} onChange={(e) => setEditingProd({ ...editingProd, price: e.target.value })} />
              <TextField label="Path Gambar" value={editingProd.image} onChange={(e) => setEditingProd({ ...editingProd, image: e.target.value })} />
              {(() => {
                let parsed: { f: string[][]; s: string[][] } = { f: [], s: [] };
                try {
                  if (editingProd.specsJson) {
                    const p = JSON.parse(editingProd.specsJson);
                    parsed = { f: p.f || [], s: p.s || [] };
                  }
                } catch {
                  parsed = { f: [], s: [] };
                }
                const updateParsed = (next: { f: string[][]; s: string[][] }) =>
                  setEditingProd({ ...editingProd, specsJson: JSON.stringify(next) });

                return (
                  <Stack spacing={2} sx={{ pt: 1 }}>
                    <Divider />
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Fitur Produk</Typography>
                      <Button
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={() => updateParsed({ ...parsed, f: [...parsed.f, ['', '']] })}
                      >
                        Tambah Fitur
                      </Button>
                    </Stack>
                    {parsed.f.length > 0 && (
                      <Table size="small">
                        <TableBody>
                          {parsed.f.map((row, idx) => (
                            <TableRow key={idx}>
                              <TableCell sx={{ pl: 0 }}>
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="Contoh: Support e-KTP & e-Money"
                                  value={row[0] || ''}
                                  onChange={(e) => {
                                    const f = [...parsed.f];
                                    f[idx] = [e.target.value, row[1] || e.target.value];
                                    updateParsed({ ...parsed, f });
                                  }}
                                />
                              </TableCell>
                              <TableCell width={40} sx={{ pr: 0 }}>
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => updateParsed({ ...parsed, f: parsed.f.filter((_, i) => i !== idx) })}
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}

                    <Divider />
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Spesifikasi Produk</Typography>
                      <Button
                        size="small"
                        startIcon={<AddIcon />}
                        onClick={() => updateParsed({ ...parsed, s: [...parsed.s, ['', '', '', '']] })}
                      >
                        Tambah Spesifikasi
                      </Button>
                    </Stack>
                    {parsed.s.length > 0 && (
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell sx={{ pl: 0 }}>Label</TableCell>
                            <TableCell>Nilai</TableCell>
                            <TableCell width={40} />
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {parsed.s.map((row, idx) => (
                            <TableRow key={idx}>
                              <TableCell sx={{ pl: 0 }}>
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="Contoh: Baterai"
                                  value={row[0] || ''}
                                  onChange={(e) => {
                                    const s = [...parsed.s];
                                    const val = row[2] || '';
                                    s[idx] = [e.target.value, row[1] || e.target.value, val, row[3] || val];
                                    updateParsed({ ...parsed, s });
                                  }}
                                />
                              </TableCell>
                              <TableCell>
                                <TextField
                                  size="small"
                                  fullWidth
                                  placeholder="Contoh: 4 × baterai AA"
                                  value={row[2] || ''}
                                  onChange={(e) => {
                                    const s = [...parsed.s];
                                    const lbl = row[0] || '';
                                    s[idx] = [lbl, row[1] || lbl, e.target.value, row[3] || e.target.value];
                                    updateParsed({ ...parsed, s });
                                  }}
                                />
                              </TableCell>
                              <TableCell sx={{ pr: 0 }}>
                                <IconButton
                                  size="small"
                                  color="error"
                                  onClick={() => updateParsed({ ...parsed, s: parsed.s.filter((_, i) => i !== idx) })}
                                >
                                  <DeleteOutlineIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </Stack>
                );
              })()}
              <FormControlLabel
                control={<Switch checked={editingProd.isActive} onChange={(e) => setEditingProd({ ...editingProd, isActive: e.target.checked })} />}
                label="Aktif"
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProdDialog(false)}>Batal</Button>
          <Button variant="contained" onClick={saveProduct}>Simpan</Button>
        </DialogActions>
      </Dialog>

      {/* Page Dialog */}
      <Dialog open={pageDialog} onClose={() => setPageDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>Edit Halaman ({editingPage?.slug})</DialogTitle>
        <DialogContent>
          {editingPage && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField label="Judul (ID)" value={editingPage.titleId} onChange={(e) => setEditingPage({ ...editingPage, titleId: e.target.value })} />
              <TextField label="Judul (EN)" value={editingPage.titleEn} onChange={(e) => setEditingPage({ ...editingPage, titleEn: e.target.value })} />
              <TextField label="Konten (ID)" multiline rows={3} value={editingPage.bodyId} onChange={(e) => setEditingPage({ ...editingPage, bodyId: e.target.value })} />
              <TextField label="Konten (EN)" multiline rows={3} value={editingPage.bodyEn} onChange={(e) => setEditingPage({ ...editingPage, bodyEn: e.target.value })} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPageDialog(false)}>Batal</Button>
          <Button variant="contained" onClick={savePage}>Simpan</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast(null)}>
        <Alert severity="success" onClose={() => setToast(null)}>{toast}</Alert>
      </Snackbar>
    </Box>
  );
}
