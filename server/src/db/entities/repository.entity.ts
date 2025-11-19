import { User } from "./user.entity";
import { BaseEntity } from "./base.entity";
import { Column, Entity, ManyToOne, OneToMany } from "typeorm";
import { ScanResult } from "./scanResult.entity";
@Entity({
      name: "repositories"
})
export class Repository extends BaseEntity {
      @Column()
      name: string;

      @Column({ default: false })
      isScanned: boolean

      @OneToMany(() => ScanResult, scanResult => scanResult.repository, { onDelete: 'CASCADE' })
      scanResults: ScanResult[];

      @Column({ nullable: true })
      description: string;

      @Column()
      owner: string;

      @Column({ nullable: true })
      url: string;

      @ManyToOne(() => User, (user) => user.repositories)
      user: User;

      @Column()
      githubId: number;
}
