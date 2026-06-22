import React, { useEffect, useState } from 'react';
import {
  Box, Button, Typography, Modal, TextField, Paper,
  Chip, IconButton, Tooltip, Dialog, DialogTitle,
  DialogContent, DialogContentText, DialogActions, Alert
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import type { GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { Edit, Delete, AddCircle } from '@mui/icons-material';
import api from '../services/api';

interface Ingredient {
  id: string;
  name: string;
  category: string;
  unit: string;
  costPerUnit: number;
  lossFactor: number;
  supplier: string | null;
}

const emptyForm = {
  name: '',
  category: '',
  unit: '',
  costPerUnit: '',
  lossFactor: '',
  supplier: '',
};

export default function IngredientsPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Estado do diálogo de confirmação de exclusão
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string; name: string }>({
    open: false, id: '', name: '',
  });

  const loadIngredients = async () => {
    try {
      const { data } = await api.get('/ingredients');
      setIngredients(data);
    } catch (e) {
      console.error('Erro ao carregar ingredientes:', e);
    }
  };

  useEffect(() => { loadIngredients(); }, []);

  const handleOpenNew = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setFormError('');
    setOpen(true);
  };

  const handleOpenEdit = (row: Ingredient) => {
    setEditingId(row.id);
    setFormData({
      name: row.name,
      category: row.category,
      unit: row.unit,
      costPerUnit: String(row.costPerUnit),
      lossFactor: String(row.lossFactor),
      supplier: row.supplier || '',
    });
    setFormError('');
    setOpen(true);
  };

  const validate = (): boolean => {
    if (!formData.name.trim()) { setFormError('O nome é obrigatório.'); return false; }
    if (!formData.category.trim()) { setFormError('A categoria é obrigatória.'); return false; }
    if (!formData.unit.trim()) { setFormError('A unidade é obrigatória.'); return false; }
    const cost = parseFloat(formData.costPerUnit);
    if (isNaN(cost) || cost < 0) { setFormError('Informe um custo válido (ex: 5.50).'); return false; }
    const loss = parseFloat(formData.lossFactor);
    if (isNaN(loss) || loss < 0 || loss > 1) { setFormError('O fator de perda deve ser entre 0 e 1 (ex: 0.10 = 10%).'); return false; }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        category: formData.category.trim(),
        unit: formData.unit.trim(),
        costPerUnit: parseFloat(formData.costPerUnit),
        lossFactor: parseFloat(formData.lossFactor),
        supplier: formData.supplier.trim() || null,
      };

      if (editingId) {
        await api.put(`/ingredients/${editingId}`, payload);
      } else {
        await api.post('/ingredients', payload);
      }
      setOpen(false);
      loadIngredients();
    } catch (e: any) {
      setFormError(e.response?.data?.message || 'Erro ao salvar. Verifique os dados.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await api.delete(`/ingredients/${deleteDialog.id}`);
      setDeleteDialog({ open: false, id: '', name: '' });
      loadIngredients();
    } catch (e: any) {
      alert(e.response?.data?.message || 'Erro ao excluir ingrediente.');
    }
  };

  const columns: GridColDef[] = [
    { field: 'name', headerName: 'Nome do Ingrediente', flex: 1.5, minWidth: 160 },
    { field: 'category', headerName: 'Categoria', width: 140 },
    { field: 'unit', headerName: 'Unidade', width: 90 },
    {
      field: 'costPerUnit',
      headerName: 'Custo/Unid. (R$)',
      type: 'number',
      width: 150,
      // MUI X v6: valueFormatter recebe { value }
      valueFormatter: ({ value }: { value: number }) =>
        `R$ ${Number(value ?? 0).toFixed(2)}`,
    },
    {
      field: 'lossFactor',
      headerName: 'Fator de Perda',
      width: 140,
      renderCell: (params: GridRenderCellParams) => {
        const pct = Number(params.value ?? 0) * 100;
        return (
          <Chip
            label={`${pct.toFixed(0)}%`}
            color={pct > 10 ? 'warning' : 'success'}
            size="small"
          />
        );
      },
    },
    { field: 'supplier', headerName: 'Fornecedor', flex: 1, minWidth: 120 },
    {
      field: 'actions',
      headerName: 'Ações',
      width: 110,
      sortable: false,
      filterable: false,
      renderCell: (params: GridRenderCellParams<Ingredient>) => (
        <Box display="flex" gap={0.5} alignItems="center" height="100%">
          <Tooltip title="Editar ingrediente">
            <IconButton
              size="small"
              sx={{ color: '#1976d2' }}
              onClick={() => handleOpenEdit(params.row as Ingredient)}
            >
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Excluir ingrediente">
            <IconButton
              size="small"
              sx={{ color: '#d32f2f' }}
              onClick={() =>
                setDeleteDialog({ open: true, id: params.row.id, name: params.row.name })
              }
            >
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight="900">Gestão de Ingredientes</Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {ingredients.length} insumo(s) cadastrado(s)
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddCircle />}
          onClick={handleOpenNew}
          sx={{ backgroundColor: '#e91e63', '&:hover': { backgroundColor: '#c2185b' }, py: 1.2, px: 3, fontWeight: 'bold' }}
        >
          Cadastrar Ingrediente
        </Button>
      </Box>

      {/* Tabela */}
      <Paper elevation={2} sx={{ height: 560, width: '100%', borderRadius: 3, overflow: 'hidden' }}>
        <DataGrid
          rows={ingredients}
          columns={columns}
          disableRowSelectionOnClick
          sx={{
            border: 'none',
            '& .MuiDataGrid-columnHeaders': { backgroundColor: '#f8f9fa', fontWeight: 'bold', fontSize: '0.85rem' },
            '& .MuiDataGrid-row:hover': { backgroundColor: '#fce4ec20' },
          }}
        />
      </Paper>

      {/* Modal Cadastro / Edição */}
      <Modal open={open} onClose={() => setOpen(false)}>
        <Box
          sx={{
            position: 'absolute', top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '90%', sm: 500 },
            bgcolor: 'background.paper', p: 4, borderRadius: 3, boxShadow: 24,
          }}
        >
          <Typography variant="h5" mb={1} fontWeight="bold" color="#e91e63">
            {editingId ? '✏️ Editar Ingrediente' : '+ Novo Ingrediente'}
          </Typography>
          <Typography variant="body2" color="text.secondary" mb={3}>
            Campos marcados com * são obrigatórios.
          </Typography>

          {formError && <Alert severity="error" sx={{ mb: 2 }}>{formError}</Alert>}

          <TextField fullWidth label="Nome do Ingrediente *" margin="dense" value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })} />
          <TextField fullWidth label="Categoria (ex: Secos, Laticínios) *" margin="dense" value={formData.category}
            onChange={e => setFormData({ ...formData, category: e.target.value })} />
          <TextField fullWidth label="Unidade de Medida (ex: kg, L, un) *" margin="dense" value={formData.unit}
            onChange={e => setFormData({ ...formData, unit: e.target.value })} />
          <TextField
            fullWidth label="Custo por Unidade (R$) *" margin="dense" type="number"
            inputProps={{ min: 0, step: 0.01 }}
            value={formData.costPerUnit}
            helperText="Ex: 5.50 para R$ 5,50 por kg"
            onChange={e => setFormData({ ...formData, costPerUnit: e.target.value })}
          />
          <TextField
            fullWidth label="Fator de Perda *" margin="dense" type="number"
            inputProps={{ min: 0, max: 1, step: 0.01 }}
            value={formData.lossFactor}
            helperText="Entre 0 e 1. Ex: 0.10 = 10% de perda no preparo"
            onChange={e => setFormData({ ...formData, lossFactor: e.target.value })}
          />
          <TextField fullWidth label="Fornecedor (opcional)" margin="dense" value={formData.supplier}
            onChange={e => setFormData({ ...formData, supplier: e.target.value })} />

          <Box display="flex" gap={2} mt={3}>
            <Button variant="outlined" fullWidth onClick={() => setOpen(false)}>Cancelar</Button>
            <Button
              variant="contained" fullWidth disabled={saving}
              sx={{ backgroundColor: '#e91e63', '&:hover': { backgroundColor: '#c2185b' } }}
              onClick={handleSave}
            >
              {saving ? 'Salvando...' : editingId ? 'Salvar Alterações' : 'Cadastrar'}
            </Button>
          </Box>
        </Box>
      </Modal>

      {/* Diálogo de confirmação de exclusão */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: '', name: '' })}>
        <DialogTitle sx={{ fontWeight: 'bold', color: '#d32f2f' }}>⚠️ Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja excluir o ingrediente <strong>"{deleteDialog.name}"</strong>?
            <br />Esta ação não pode ser desfeita e pode impactar receitas que usam esse insumo.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ pb: 2, px: 3 }}>
          <Button onClick={() => setDeleteDialog({ open: false, id: '', name: '' })}>
            Cancelar
          </Button>
          <Button variant="contained" color="error" onClick={handleDeleteConfirm}>
            Sim, Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
