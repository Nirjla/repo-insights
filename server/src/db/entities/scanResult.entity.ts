import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from "typeorm";
import { Repository } from "./repository.entity";
import { Vulnerability } from "./vulnerability.entity";

@Entity()
export class ScanResult {
      @PrimaryGeneratedColumn("uuid")
      id: string;

      @ManyToOne(() => Repository, repository => repository.scanResults, { onDelete: 'CASCADE' })
      repository: Repository;

      @CreateDateColumn()
      scanDate: Date;

      @Column()
      dependenciesCount: number;

      @Column({ default: 0 })
      outdatedDependenciesCount: number;

      @Column({ type: "text", nullable: true })
      outdatedDependencies: string; // JSON stringified array of outdated dependencies

      @Column()
      vulnerabilitiesCount: number;

      @Column({ default: 0 })
      criticalVulnerabilities: number;

      @Column({ default: 0 })
      highVulnerabilities: number;

      @Column({ default: 0 })
      mediumVulnerabilities: number;

      @Column({ default: 0 })
      lowVulnerabilities: number;

      @OneToMany(() => Vulnerability, vulnerability => vulnerability.scanResult, { onDelete: 'CASCADE' })
      vulnerabilities: Vulnerability[];

      @Column({ default: null })
      healthScore: number;

      @Column({ default: null })
      outdatedPercentage: number;

      @Column({ default: null })
      status: string;

      @Column({ nullable: true })
      errorMessage?: string;
}