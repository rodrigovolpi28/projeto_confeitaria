import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Checkbox, FormControlLabel, Divider, CircularProgress, Button } from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowBack, Kitchen, PictureAsPdf } from '@mui/icons-material';
import api from '../services/api';

export default function RecipeDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<any>(null);

  useEffect(() => {
    api.get(`/recipes/${id}`).then(res => setRecipe(res.data)).catch(console.error);
  }, [id]);

  const handleExportPdf = async () => {
    try {
      const response = await api.get(`/recipes/${id}/export`, { responseType: 'blob' });
      // Cria a URL em memória do PDF devolvido
      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      // Nome dinâmico para facilitar
      link.setAttribute('download', `Ficha_Tecnica_${recipe.name.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Erro ao exportar PDF', error);
      alert('Não foi possível gerar o PDF. Verifique se o servidor está online.');
    }
  };

  if (!recipe) return <Box p={5} textAlign="center"><CircularProgress size={60} color="secondary" /></Box>;

  return (
    <Box sx={{ maxWidth: 900, margin: '0 auto' }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Button startIcon={<ArrowBack />} onClick={() => navigate('/recipes')} sx={{ fontWeight: 'bold', color: '#616161' }}>
          Voltar para Receitas
        </Button>
        <Button startIcon={<PictureAsPdf />} variant="contained" color="error" onClick={handleExportPdf}>
          Exportar PDF
        </Button>
      </Box>

      {/* PAINEL FINANCEIRO DE ALTO CONTRASTE */}
      <Paper sx={{ p: 4, mb: 4, borderRadius: 3, backgroundColor: '#fff', borderLeft: '8px solid #c2185b', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <Typography variant="h5" fontWeight="bold" color="text.primary" mb={1}>Resumo Financeiro da Produção</Typography>
        <Box display="flex" gap={6} flexWrap="wrap" mt={3}>
          <Box>
            <Typography variant="subtitle1" color="text.secondary" fontWeight="bold">Custo Unitário Calculado</Typography>
            <Typography variant="h4" fontWeight="900" color="error.main">
              R$ {recipe.costs?.unitCost?.toFixed(2) || '0.00'}
            </Typography>
          </Box>
          <Box>
            <Typography variant="subtitle1" color="text.secondary" fontWeight="bold">Preço Sugerido (Venda)</Typography>
            <Typography variant="h4" fontWeight="900" color="success.main">
              R$ {recipe.costs?.suggestedPrice?.toFixed(2) || '0.00'}
            </Typography>
          </Box>
          <Box>
            <Typography variant="subtitle1" color="text.secondary" fontWeight="bold">Margem Aplicada</Typography>
            <Typography variant="h5" fontWeight="bold" color="primary.main">
              {recipe.markupPercent}%
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* MODO COZINHA (HANDS-ON) */}
      <Paper sx={{ p: 6, borderRadius: 4, backgroundColor: '#121212', color: '#ffffff', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Box display="flex" alignItems="center" gap={2}>
            <Kitchen sx={{ fontSize: 50, color: '#ff4081' }} />
            <Typography variant="h2" fontWeight="900" sx={{ letterSpacing: 2 }}>{recipe.name}</Typography>
          </Box>
          <Box textAlign="right" sx={{ backgroundColor: 'rgba(255, 64, 129, 0.1)', p: 2, borderRadius: 2, border: '2px solid #ff4081' }}>
            <Typography variant="h6" color="#ff4081" fontWeight="bold" textTransform="uppercase">Rendimento</Typography>
            <Typography variant="h3" fontWeight="900">{recipe.yield} {recipe.yieldUnit}</Typography>
          </Box>
        </Box>
        
        <Divider sx={{ backgroundColor: '#333', my: 5 }} />
        
        <Typography variant="h4" fontWeight="bold" color="#ff4081" mb={4} sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
          Checklist de Ingredientes
        </Typography>

        {recipe.ingredients.map((item: any) => {
          const name = item.ingredient ? item.ingredient.name : (item.subproduct ? item.subproduct.name : 'Desconhecido');
          const unit = item.ingredient ? item.ingredient.unit : (item.subproduct ? item.subproduct.yieldUnit : '');
          
          return (
            <Box key={item.id} sx={{ mb: 3, p: 3, backgroundColor: '#1e1e1e', borderRadius: 3, borderLeft: '4px solid #333', transition: 'all 0.2s', '&:hover': { backgroundColor: '#2c2c2c', borderLeftColor: '#ff4081' } }}>
              <FormControlLabel 
                control={<Checkbox sx={{ color: '#ff4081', '&.Mui-checked': { color: '#ff4081' }, transform: 'scale(2)', mr: 3, ml: 1 }} />} 
                label={
                  <Typography variant="h4" fontWeight="500">
                    <span style={{ color: '#ff4081', fontWeight: '900' }}>{item.quantity}</span> <span style={{ color: '#aaa', fontSize: '1.5rem' }}>{unit}</span> - <span style={{ fontWeight: 'bold', color: '#fff' }}>{name}</span>
                  </Typography>
                } 
                sx={{ width: '100%', m: 0 }}
              />
            </Box>
          );
        })}
      </Paper>
    </Box>
  );
}
