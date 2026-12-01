import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, RotuloCliente, Usuario } from '../models/api.models';

const TOKEN_KEY = 'af_token';
const USER_KEY = 'af_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly usuario = signal<Usuario | null>(this.carregarUsuarioSalvo());
  readonly autenticado = computed(() => !!this.usuario() && !!this.obterToken());

  readonly rotuloSingular = computed(() => {
    const r = this.usuario()?.rotuloCliente ?? 'CLIENTE';
    return r === 'PACIENTE' ? 'Paciente' : r === 'ALUNO' ? 'Aluno' : 'Cliente';
  });

  readonly rotuloSingularMin = computed(() => this.rotuloSingular().toLowerCase());

  readonly rotuloPlural = computed(() => {
    const r = this.usuario()?.rotuloCliente ?? 'CLIENTE';
    return r === 'PACIENTE' ? 'Pacientes' : r === 'ALUNO' ? 'Alunos' : 'Clientes';
  });

  readonly rotuloPluralMin = computed(() => this.rotuloPlural().toLowerCase());

  login(email: string, senha: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, senha }).pipe(
      tap((res) => this.salvarSessao(res))
    );
  }

  cadastrar(dados: {
    nome: string;
    email: string;
    senha: string;
    nomeNegocio: string;
    fusoHorario: string;
    rotuloCliente: RotuloCliente;
  }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/cadastro', dados).pipe(
      tap((res) => this.salvarSessao(res))
    );
  }

  atualizarUsuarioLocal(usuarioAtualizado: Usuario): void {
    localStorage.setItem(USER_KEY, JSON.stringify(usuarioAtualizado));
    this.usuario.set(usuarioAtualizado);
  }

  obterToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.usuario.set(null);
    this.router.navigate(['/login']);
  }

  private salvarSessao(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.usuario));
    this.usuario.set(res.usuario);
  }

  private carregarUsuarioSalvo(): Usuario | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as Usuario) : null;
    } catch {
      return null;
    }
  }
}
