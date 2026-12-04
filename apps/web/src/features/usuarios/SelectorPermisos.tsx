'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  definicionesDePermisos,
  GRUPOS_DE_PERMISOS,
  nombresDeRoles,
  PERMISOS_ASIGNABLES,
  permisosDelRol,
  type Permiso,
  type Rol,
} from '@stock/shared';

interface Props {
  rol: Rol;
  valor: Permiso[];
  alCambiar: (permisos: Permiso[]) => void;
  deshabilitado?: boolean;
}

/** Mismo conjunto de permisos, sin importar el orden. */
export function mismosPermisos(a: readonly Permiso[], b: readonly Permiso[]): boolean {
  return a.length === b.length && a.every((p) => b.includes(p));
}

/**
 * Permisos de un usuario que no es administrador, agrupados por módulo. Parte de los de su
 * rol; lo que se agrega de más se marca como "Extra". Se arma solo desde el catálogo de roles.ts.
 */
export function SelectorPermisos({ rol, valor, alCambiar, deshabilitado }: Props) {
  const delRol = permisosDelRol(rol).filter((p) => PERMISOS_ASIGNABLES.includes(p));
  const personalizado = !mismosPermisos(valor, delRol);

  const alternar = (permiso: Permiso, activo: boolean) =>
    alCambiar(PERMISOS_ASIGNABLES.filter((p) => (p === permiso ? activo : valor.includes(p))));

  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
        <Typography variant="subtitle2" component="h3">
          Permisos
        </Typography>
        {personalizado && (
          <Button size="small" onClick={() => alCambiar(delRol)} disabled={deshabilitado}>
            Volver a los de {nombresDeRoles[rol].toLowerCase()}
          </Button>
        )}
      </Stack>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
        Arranca con los de su rol. Lo que marques de más le da acceso a esa parte del sistema.
      </Typography>

      <Stack spacing={1.5}>
        {GRUPOS_DE_PERMISOS.map((grupo) => {
          const delGrupo = PERMISOS_ASIGNABLES.filter((p) => definicionesDePermisos[p].grupo === grupo.id);
          if (delGrupo.length === 0) return null;
          return (
            <Box key={grupo.id} component="fieldset" sx={{ border: 0, m: 0, p: 0 }}>
              <Typography component="legend" variant="overline" sx={{ color: 'text.secondary', lineHeight: 2 }}>
                {grupo.nombre}
              </Typography>
              <Stack spacing={0.25}>
                {delGrupo.map((permiso) => {
                  const definicion = definicionesDePermisos[permiso];
                  const marcado = valor.includes(permiso);
                  const extra = marcado && !delRol.includes(permiso);
                  return (
                    <FormControlLabel
                      key={permiso}
                      disabled={deshabilitado}
                      sx={{ alignItems: 'flex-start', mr: 0, ml: -0.5 }}
                      control={
                        <Checkbox
                          size="small"
                          checked={marcado}
                          onChange={(e) => alternar(permiso, e.target.checked)}
                          sx={{ py: 0.5 }}
                        />
                      }
                      label={
                        <Box sx={{ pt: 0.5 }}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {definicion.nombre}
                            </Typography>
                            {extra && <Chip size="small" color="secondary" variant="outlined" label="Extra" />}
                          </Stack>
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                            {definicion.descripcion}
                          </Typography>
                        </Box>
                      }
                    />
                  );
                })}
              </Stack>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
