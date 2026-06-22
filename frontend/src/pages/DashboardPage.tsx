import React, { useEffect, useState } from 'react';
import { Box, Typography, Grid, Paper, Alert, AlertTitle, CircularProgress } from '@mui/material';
import { TrendingUp, Warning, ErrorOutline } from '@mui/icons-material';
import api from '../services/api';

export default function DashboardPage() {
  const [recipes, setRecipes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const res = await api.get('/recipes');
        // Para ter o custo em tempo real, buscamos o detalhe de cada uma
        const detailedRecipes = await Promise.all(
          res.data.map(async (r: any) => {
            const detail = await api.get(`/recipes/${r.id}`);
            return detail.data;
          })
        );
        setRecipes(detailedRecipes);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) return <Box p={5} textAlign="center"><CircularProgress /></Box>;

  // Detectando margens esmagadas:
  // Se o custo unitário já representa > 60% do preço sugerido (margem bruta muito apertada devido ao aumento dos insumos).
  const recipesAtRisk = recipes.filter(r => {
    if (!r.costs || !r.costs.suggestedPrice) return false;
    const costRatio = r.costs.unitCost / r.costs.suggestedPrice;
    return costRatio > 0.6; 
  });

  return (
    <Box>
      <Typography variant="h4" mb={4} fontWeight="900" color="text.primary">Dashboard Analítico</Typography>
      
      {recipesAtRisk.length > 0 && (
        <Alert 
          severity="error" 
          icon={<Warning fontSize="inherit" sx={{ pt: 1 }} />} 
          sx={{ 
            mb: 4, 
            borderRadius: 3, 
            backgroundColor: '#ffebee', 
            color: '#c62828',
            border: '1px solid #ef9a9a',
            '& .MuiAlert-message': { width: '100%' } 
          }}
        >
          <AlertTitle sx={{ fontWeight: 'bold', fontSize: '1.2rem', mb: 1 }}>Atenção: Margens em Risco!</AlertTitle>
          <Typography variant="body1" mb={2}>
            O aumento recente nos insumos esmagou a margem de lucro dos seguintes produtos. Considere reajustar o preço de venda do seu cardápio!
          </Typography>
          <Box mt={2}>
            {recipesAtRisk.map(r => (
              <Paper key={r.id} sx={{ p: 2, mb: 1.5, backgroundColor: '#fff', borderLeft: '6px solid #d32f2f', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box display="flex" alignItems="center" gap={1}>
                  <ErrorOutline color="error" />
                  <Typography fontWeight="bold" fontSize="1.1rem">{r.name}</Typography>
                </Box>
                <Box textAlign="right">
                  <Typography color="error.main" fontWeight="bold">
                    Custo Unitário: R$ {r.costs.unitCost.toFixed(2)}
                  </Typography>
                  <Typography color="text.secondary" variant="body2">
                    Preço Sugerido Ideal: R$ {r.costs.suggestedPrice.toFixed(2)}
                  </Typography>
                </Box>
              </Paper>
            ))}
          </Box>
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={4}>
          <Paper elevation={2} sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2, borderRadius: 4 }}>
            <Box sx={{ p: 2, backgroundColor: '#fce4ec', borderRadius: '50%', display: 'flex' }}>
              <TrendingUp sx={{ color: '#e91e63', fontSize: 32 }} />
            </Box>
            <Box>
              <Typography variant="h4" fontWeight="900" color="text.primary">{recipes.length}</Typography>
              <Typography color="text.secondary" fontWeight="bold" variant="body1">Receitas Cadastradas</Typography>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
