import { emailValido, formatarTelefone, normalizarTelefoneBr } from './format.utils';

describe('format.utils — telefone e e-mail', () => {
  it('normaliza telefones brasileiros com a mesma regra do backend', () => {
    expect(normalizarTelefoneBr('(11) 99812-3401')).toBe('+5511998123401');
    expect(normalizarTelefoneBr('011 99812-3401')).toBe('+5511998123401');
    expect(normalizarTelefoneBr('55 21 3234-5678')).toBe('+552132345678');
    expect(normalizarTelefoneBr('+5511998123401')).toBe('+5511998123401');
    expect(normalizarTelefoneBr('99812-3401')).toBeNull();
    expect(normalizarTelefoneBr('')).toBeNull();
  });

  it('formata o telefone gravado para exibição', () => {
    expect(formatarTelefone('+5511998123401')).toBe('(11) 99812-3401');
    expect(formatarTelefone('+552132345678')).toBe('(21) 3234-5678');
    expect(formatarTelefone('9999-0000')).toBe('9999-0000');
    expect(formatarTelefone(null)).toBe('');
  });

  it('valida o formato do e-mail', () => {
    expect(emailValido('ana@email.com')).toBeTrue();
    expect(emailValido('  ana@email.com  ')).toBeTrue();
    expect(emailValido('ana@')).toBeFalse();
    expect(emailValido('')).toBeFalse();
    expect(emailValido(null)).toBeFalse();
  });
});
