import { Repository } from "./repository.entity";
import { BaseEntity } from "./base.entity";
import { Column, Entity, OneToMany } from "typeorm";
@Entity({
      name: "users"
})
export class User extends BaseEntity {
      @Column({ nullable: true })
      name: string;

      @Column({ unique: true })
      email: string;

      @Column({ nullable: true })
      password: string;

      @Column({ nullable: true })
      avatar: string;

      @Column({ unique: true, nullable: true })
      githubId: string;

      @Column({ unique: true, nullable: true })
      googleId: string;

      @Column({ nullable: true })
      githubAccessToken: string;

      @OneToMany(() => Repository, (repository) => repository.user)
      repositories: Repository[];
}