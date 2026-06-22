import React, { useEffect, useState } from 'react';
import {
  Box, Button, Typography, Paper, TextField, MenuItem,
  Modal, IconButton, Grid, Tooltip, Dialog, DialogTitle,
  DialogContent, DialogContentText, DialogActions, Alert,
  Chip
} from '@mui/material';
import { Delete, Visibility, MenuBook, Edit, AddCircle, AddShoppingCart } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

interface Recipe {
  id: string;
  name: string;
  category: string;
  yield: number;
  yieldUnit: string;
  markupPercent: number;
  salesTaxPercent: number;
  laborValue: number;
  laborTime: number;
  extraCosts: number;
  ingredients: any[];
}

const emptyForm = {
  name: '', category: '', yield: 1, yieldUnit: 'un',
  markupPercent: 30, salesTaxPercent: 5,
  laborValue: 0, laborTime: 0, extraCosts: 0,
};

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ingredientsList, setIngredientsList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [items, setItems] = useState<any[]>([]);
  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string; name: string }>({
    open: false, id: '', name: '',
  });
  const navigate = useNavigate();

  const loadData = async () => {
    const [resRec, resIng] = await Promise.all([api.get('/recipes'), api.get('/ingredients')]);
    setRecipes(resRec.data);
    setIngredientsList(resIng.data);
  };

  useEffect(() => { loadData(); }, []);

  const handleOpenNew = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setItems([]);
    setFormError('');
    setOpen(true);
  };

  const handleOpenEdit = async (recipe: Recipe) => {
    setEditingId(recipe.id);
    setFormData({
      name: recipe.name,
      category: recipe.category,
      yield: recipe.yield,
      yieldUnit: recipe.yieldUnit,
      markupPercent: recipe.markupPercent,
      salesTaxPercent: recipe.salesTaxPercent,
      laborValue: recipe.laborValue,
      laborTime: recipe.laborTime,
      extraCosts: recipe.extraCosts,
    });
    // Busca detalhes completos para carregar os itens atuais
    try {
      const { data } = await api.get(`/recipes/${recipe.id}`);
      setItems(data.ingredients.map((i: any) => ({
        ingredientId: i.ingredientId || '',
        subproductId: i.subproductId || '',
        quantity: i.quantity,
      })));
    } catch {
      setItems([]);
    }
    setFormError('');
    setOpen(true);
  };

  const handleAddItem = () => {
    setItems([...items, { ingredientId: '', subproductId: '', quantity: 1 }]);
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) { setFormError('O nome da receita é obrigatório.'); return; }
    if (formData.yield <= 0) { setFormError('O rendimento deve ser maior que zero.'); return; }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        yield: Number(formData.yield),
        markupPercent: Number(formData.markupPercent),
        salesTaxPercent: Number(formData.salesTaxPercent),
        laborValue: Number(formData.laborValue),
        laborTime: Number(formData.laborTime),
        extraCosts: Number(formData.extraCosts),
        items: items
          .filter(i => i.ingredientId || i.subproductId)
          .map(i => ({
            quantity: Number(i.quantity),
            ingredientId: i.ingredientId || null,
            subproductId: i.subproductId || null,
          })),
      };

      if (editingId) {
        await api.put(`/recipes/${editingId}`, payload);
      } else {
        await api.post('/recipes', payload);
      }
      setOpen(false);
      loadData();
    } catch (e: any) {
      setFormError(e.response?.data?.message || 'Erro ao salvar receita. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/recipes/${deleteDialog.id}`);
      setDeleteDialog({ open: false, id: '', name: '' });
      loadData();
    } catch (e: any) {
      alert(e.response?.data?.message || 'Erro ao excluir receita.');
    }
  };

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight="900">Receitas e Subprodutos</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {recipes.length} receita(s) cadastrada(s)
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddCircle />}
          onClick={handleOpenNew}
          sx={{ backgroundColor: '#c2185b', '&:hover': { backgroundColor: '#880e4f' }, py: 1.2, px: 3, fontWeight: 'bold' }}
        >
          Montar Receita
        </Button>
      </Box>

      {/* Cards de Receitas */}
      <Grid container spacing={3}>
        {recipes.length === 0 && (
          <Grid item xs={12}>
            <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
              <MenuBook sx={{ fontSize: 60, color: '#e0e0e0', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">Nenhuma receita cadastrada ainda.</Typography>
              <Typography variant="body2" color="text.secondary">Clique em "Montar Receita" para começar.</Typography>
            </Paper>
          </Grid>
        )}
        {recipes.map((r) => (
          <Grid item xs={12} sm={6} md={4} key={r.id}>
            <Paper
              elevation={3}
              sx={{
                p: 3, display: 'flex', flexDirection: 'column', gap: 1.5,
                borderRadius: 3, borderTop: '6px solid #e91e63',
                transition: 'box-shadow 0.2s',
                '&:hover': { boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }
              }}
            >
              {/* Título e categoria */}
              <Box display="flex" alignItems="center" gap={1} justifyContent="space-between">
                <Box display="flex" alignItems="center" gap={1}>
                  <MenuBook color="primary" />
                  <Typography variant="h6" fontWeight="bold">{r.name}</Typography>
                </Box>
                {r.category && (
                  <Chip label={r.category} size="small" sx={{ backgroundColor: '#fce4ec', color: '#c2185b', fontWeight: 'bold' }} />
                )}
              </Box>

              <Typography variant="body2" color="text.secondary">
                Rendimento: <strong>{r.yield} {r.yieldUnit}</strong>
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Margem: <strong>{r.markupPercent}%</strong> · Taxa Venda: <strong>{r.salesTaxPercent}%</strong>
              </Typography>

              {/* Botões de ação */}
              <Box display="flex" gap={1} mt={1} flexWrap="wrap">
                <Button
                  startIcon={<Visibility />}
                  variant="outlined"
                  size="small"
                  onClick={() => navigate(`/recipes/${r.id}`)}
                  sx={{ flex: 1, borderColor: '#c2185b', color: '#c2185b', '&:hover': { backgroundColor: '#fce4ec' } }}
                >
                  Ver Detalhes
                </Button>
                <Tooltip title="Editar receita">
                  <IconButton
                    size="small"
                    sx={{ color: '#1976d2', border: '1px solid #1976d2', borderRadius: 1.5 }}
                    onClick={() => handleOpenEdit(r)}
                  >
                    <Edit fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Excluir receita">
                  <IconButton
                    size="small"
                    sx={{ color: '#d32f2f', border: '1px solid #d32f2f', borderRadius: 1.5 }}
                    onClick={() => setDeleteDialog({ open: true, id: r.id, name: r.name })}
                  >
                    <Delete fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Modal Criar / Editar Receita */}
      <Modal open={open} onClose={() => setOpen(false)} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Box
          sx={{
            width: { xs: '95%', sm: 720 }, bgcolor: 'background.paper',
            p: { xs: 3, sm: 5 }, borderRadius: 3, outline: 'none',
            maxHeight: '90vh', overflowY: 'auto',
          }}
        >
          <Typography variant="h5" mb={1} fontWeight="bold" color="#c2185b">
            {editingId ? '✏️ Editar Receita' : '+ Montar Nova Receita'}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Preencha os dados financeiros e adicione os insumos utilizados.
          </Typography>

          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Nome da Receita *" value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Categoria" value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth label="Rendimento *" type="number" value={formData.yield}
                inputProps={{ min: 1 }}
                onChange={e => setFormData({ ...formData, yield: Number(e.target.value) })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth label="Unidade (ex: bolos, fatias)" value={formData.yieldUnit}
                onChange={e => setFormData({ ...formData, yieldUnit: e.target.value })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth label="Custos Extras (R$)" type="number" value={formData.extraCosts}
                inputProps={{ min: 0, step: 0.01 }}
                onChange={e => setFormData({ ...formData, extraCosts: Number(e.target.value) })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth label="Valor Mão de Obra (R$/h)" type="number" value={formData.laborValue}
                inputProps={{ min: 0, step: 0.01 }}
                onChange={e => setFormData({ ...formData, laborValue: Number(e.target.value) })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth label="Tempo de Preparo (min)" type="number" value={formData.laborTime}
                inputProps={{ min: 0 }}
                onChange={e => setFormData({ ...formData, laborTime: Number(e.target.value) })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth label="Margem de Lucro %" type="number" value={formData.markupPercent}
                inputProps={{ min: 0 }}
                onChange={e => setFormData({ ...formData, markupPercent: Number(e.target.value) })} />
            </Grid>
            <Grid item xs={6} sm={4}>
              <TextField fullWidth label="Taxa de Venda (Cartão) %" type="number" value={formData.salesTaxPercent}
                inputProps={{ min: 0 }}
                onChange={e => setFormData({ ...formData, salesTaxPercent: Number(e.target.value) })} />
            </Grid>
          </Grid>

          {/* Insumos */}
          <Typography variant="h6" mt={4} mb={2} color="#c2185b" fontWeight="bold">
            Insumos Utilizados
          </Typography>
          {items.map((item, idx) => (
            <Box key={idx} display="flex" gap={2} mb={2} alignItems="center">
              <TextField
                select fullWidth label="Ingrediente" value={item.ingredientId}
                onChange={e => handleItemChange(idx, 'ingredientId', e.target.value)}
              >
                {ingredientsList.map(ing => (
                  <MenuItem key={ing.id} value={ing.id}>
                    {ing.name} ({ing.unit})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                type="number" label="Quantidade" sx={{ width: 140 }}
                value={item.quantity}
                inputProps={{ min: 0, step: 0.01 }}
                onChange={e => handleItemChange(idx, 'quantity', e.target.value)}
              />
              <Tooltip title="Remover insumo">
                <IconButton color="error" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                  <Delete />
                </IconButton>
              </Tooltip>
            </Box>
          ))}

          <Button
            variant="outlined" startIcon={<AddShoppingCart />}
            onClick={handleAddItem}
            sx={{ mb: 4, borderColor: '#c2185b', color: '#c2185b' }}
          >
            Adicionar Insumo
          </Button>

          <Box display="flex" gap={2}>
            <Button variant="outlined" fullWidth onClick={() => setOpen(false)}>Cancelar</Button>
            <Button
              variant="contained" fullWidth disabled={saving}
              sx={{ backgroundColor: '#e91e63', '&:hover': { backgroundColor: '#c2185b' }, py: 1.5, fontWeight: 'bold' }}
              onClick={handleSave}
            >
              {saving ? 'Salvando...' : editingId ? 'Salvar Alterações' : 'Criar Receita'}
            </Button>
          </Box>
        </Box>
      </Modal>

      {/* Diálogo de Confirmação de Exclusão */}
      <Dialog
        open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, id: '', name: '' })}
      >
        <DialogTitle sx={{ fontWeight: 'bold', color: '#d32f2f' }}>⚠️ Excluir Receita</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja excluir a receita <strong>"{deleteDialog.name}"</strong>?
            <br />Todos os insumos vinculados também serão removidos. Esta ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ pb: 2, px: 3 }}>
          <Button onClick={() => setDeleteDialog({ open: false, id: '', name: '' })}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDeleteConfirm}>
            Sim, Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
